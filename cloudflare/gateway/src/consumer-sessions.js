const SESSION_COOKIE="__Host-mr_session";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IDLE_TTL_SECONDS=12*60*60;
const ABSOLUTE_TTL_SECONDS=30*24*60*60;
const encoder=new TextEncoder();

function iso(seconds){return new Date(seconds*1000).toISOString();}
function validIdentity(identity){
 return identity&&typeof identity.issuer==="string"&&identity.issuer.length>0&&identity.issuer.length<=512&&
  typeof identity.subject==="string"&&identity.subject.length>0&&identity.subject.length<=255;
}
function token(){
 const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
 let binary="";for(const byte of bytes)binary+=String.fromCharCode(byte);
 return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
async function hash(value){
 const digest=await crypto.subtle.digest("SHA-256",encoder.encode(value));
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
}
function constantTimeHexEqual(a,b){
 if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;
 let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);
 return mismatch===0;
}
function cookieValue(request){
 const header=request.headers.get("Cookie")||"";
 for(const part of header.split(";")){
  const index=part.indexOf("=");if(index<0)continue;
  if(part.slice(0,index).trim()===SESSION_COOKIE)return part.slice(index+1).trim();
 }
 return null;
}
function validToken(value){return typeof value==="string"&&/^[A-Za-z0-9_-]{43}$/.test(value);}

/**
 * Create a session only for an issuer/subject mapping previously persisted by
 * the trusted OIDC callback after full token validation. This module does not
 * validate OIDC responses and must never be called with client-supplied claims.
 */
export async function createConsumerSession(db,verifiedIdentity,{now=Math.floor(Date.now()/1000)}={}){
 if(!db||typeof db.prepare!=="function"||!validIdentity(verifiedIdentity))throw new TypeError("verified_identity_required");
 const principal=await db.prepare(
  "SELECT u.id FROM auth_identities i JOIN users u ON u.id=i.user_id WHERE i.issuer=? AND i.subject=? AND u.status='active'"
 ).bind(verifiedIdentity.issuer,verifiedIdentity.subject).first();
 if(!principal||!UUID.test(principal.id))return null;
 const rawSession=token(),csrfToken=token(),sessionHash=await hash(rawSession),csrfHash=await hash(csrfToken);
 const created=iso(now),idleExpiry=iso(now+IDLE_TTL_SECONDS),absoluteExpiry=iso(now+ABSOLUTE_TTL_SECONDS);
 await db.prepare(
  "INSERT INTO consumer_sessions (session_hash,user_id,csrf_token_hash,created_at,last_seen_at,idle_expires_at,absolute_expires_at,revoked_at) VALUES (?,?,?,?,?,?,?,NULL)"
 ).bind(sessionHash,principal.id,csrfHash,created,created,idleExpiry,absoluteExpiry).run();
 return {userId:principal.id,sessionToken:rawSession,csrfToken,cookie:SESSION_COOKIE+"="+rawSession+"; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age="+ABSOLUTE_TTL_SECONDS};
}

/** Resolve an opaque cookie to an active principal and slide only the idle expiry. */
export async function resolveConsumerSession(db,request,{now=Math.floor(Date.now()/1000)}={}){
 if(!db||typeof db.prepare!=="function")throw new TypeError("database_required");
 const raw=cookieValue(request);if(!validToken(raw))return null;
 const sessionHash=await hash(raw),timestamp=iso(now);
 const row=await db.prepare(
  "SELECT s.session_hash,s.user_id,s.csrf_token_hash,s.absolute_expires_at FROM consumer_sessions s JOIN users u ON u.id=s.user_id WHERE s.session_hash=? AND s.revoked_at IS NULL AND s.idle_expires_at>? AND s.absolute_expires_at>? AND u.status='active'"
 ).bind(sessionHash,timestamp,timestamp).first();
 if(!row)return null;
 const nextIdle=iso(Math.min(now+IDLE_TTL_SECONDS,Math.floor(Date.parse(row.absolute_expires_at)/1000)));
 const update=await db.prepare(
  "UPDATE consumer_sessions SET last_seen_at=?,idle_expires_at=? WHERE session_hash=? AND revoked_at IS NULL AND idle_expires_at>? AND absolute_expires_at>? AND EXISTS (SELECT 1 FROM users WHERE users.id=consumer_sessions.user_id AND users.status='active')"
 ).bind(timestamp,nextIdle,sessionHash,timestamp,timestamp).run();
 if(update?.meta?.changes!==1)return null;
 return {userId:row.user_id,csrfTokenHash:row.csrf_token_hash};
}

export async function verifyConsumerCsrf(session,suppliedToken){
 if(!session||typeof session.csrfTokenHash!=="string"||!validToken(suppliedToken))return false;
 return constantTimeHexEqual(session.csrfTokenHash,await hash(suppliedToken));
}

export async function revokeConsumerSession(db,request,{now=Math.floor(Date.now()/1000)}={}){
 const raw=cookieValue(request);if(!validToken(raw))return false;
 const result=await db.prepare(
  "UPDATE consumer_sessions SET revoked_at=? WHERE session_hash=? AND revoked_at IS NULL"
 ).bind(iso(now),await hash(raw)).run();
 return (result?.meta?.changes||0)>0;
}

export function clearConsumerSessionCookie(){
 return SESSION_COOKIE+"=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0";
}
