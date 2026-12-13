import test from "node:test";
import assert from "node:assert/strict";
import {
 createConsumerSession,
 resolveConsumerSession,
 verifyConsumerCsrf,
 revokeConsumerSession,
 clearConsumerSessionCookie,
} from "../src/consumer-sessions.js";

const USER="11111111-1111-4111-8111-111111111111";
const IDENTITY={issuer:"https://identity.example.test",subject:"subject-123"};
const NOW=Date.parse("2026-12-14T12:00:00.000Z")/1000;

class SessionD1 {
 constructor(){this.user={id:USER,status:"active"};this.session=null;this.identityExists=true;this.identity={issuer:"https://identity.example.test",subject:"subject-123"};}
 prepare(sql){
  const db=this;let params=[];
  return {
   bind(...values){params=values;return this;},
   async first(){
    if(sql.includes("FROM auth_identities i JOIN users u")){const [issuer,subject]=params;return db.identityExists&&issuer===db.identity.issuer&&subject===db.identity.subject&&db.user.status==="active"?{id:db.user.id}:null;}
    if(sql.includes("FROM consumer_sessions s JOIN users u")){
     const [hash,idle,absolute]=params,row=db.session;
     if(!row||row.session_hash!==hash||row.revoked_at!==null||row.idle_expires_at<=idle||row.absolute_expires_at<=absolute||db.user.status!=="active")return null;
     return {session_hash:row.session_hash,user_id:row.user_id,csrf_token_hash:row.csrf_token_hash,absolute_expires_at:row.absolute_expires_at};
    }
    throw new Error("Unexpected first SQL: "+sql);
   },
   async run(){
    if(sql.startsWith("INSERT INTO consumer_sessions")){
     const [session_hash,user_id,csrf_token_hash,created_at,last_seen_at,idle_expires_at,absolute_expires_at]=params;
     db.session={session_hash,user_id,csrf_token_hash,created_at,last_seen_at,idle_expires_at,absolute_expires_at,revoked_at:null};
     return {meta:{changes:1}};
    }
    if(sql.startsWith("UPDATE consumer_sessions SET last_seen_at")){
     const [last_seen_at,idle_expires_at,hash,idle,absolute]=params,row=db.session;
     if(!row||row.session_hash!==hash||row.revoked_at!==null||row.idle_expires_at<=idle||row.absolute_expires_at<=absolute||db.user.status!=="active")return {meta:{changes:0}};
     row.last_seen_at=last_seen_at;row.idle_expires_at=idle_expires_at;return {meta:{changes:1}};
    }
    if(sql.startsWith("UPDATE consumer_sessions SET revoked_at")){
     const [revoked_at,hash]=params,row=db.session;
     if(!row||row.session_hash!==hash||row.revoked_at!==null)return {meta:{changes:0}};
     row.revoked_at=revoked_at;return {meta:{changes:1}};
    }
    throw new Error("Unexpected run SQL: "+sql);
   }
  };
 }
}

function requestWithCookie(cookie){
 return new Request("https://site.example.test/private",{headers:cookie?{Cookie:cookie}:{}});
}
function cookiePair(session){return session.cookie.split(";")[0];}

test("session creation requires a persisted verified identity mapping and active principal",async()=>{
 const db=new SessionD1();
 assert.equal(await createConsumerSession(db,{issuer:"https://evil.test",subject:"untrusted"},{now:NOW}),null);
 db.identityExists=false;
 assert.equal(await createConsumerSession(db,IDENTITY,{now:NOW}),null);
 db.identityExists=true;db.user.status="disabled";
 assert.equal(await createConsumerSession(db,IDENTITY,{now:NOW}),null);
 db.user.status="active";
 const session=await createConsumerSession(db,IDENTITY,{now:NOW});
 assert.equal(session.userId,USER);
 assert.match(session.cookie,/^__Host-mr_session=[A-Za-z0-9_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax;/);
 assert.equal(db.session.session_hash.length,64);
 assert.notEqual(db.session.session_hash,session.sessionToken);
 assert.equal(db.session.csrf_token_hash.length,64);
 assert.notEqual(db.session.csrf_token_hash,session.csrfToken);
});

test("session resolves only through opaque cookie, active principal and unexpired server record",async()=>{
 const db=new SessionD1(),session=await createConsumerSession(db,IDENTITY,{now:NOW});
 const resolved=await resolveConsumerSession(db,requestWithCookie(cookiePair(session)),{now:NOW+60});
 assert.equal(resolved.userId,USER);
 assert.equal(db.session.last_seen_at,new Date((NOW+60)*1000).toISOString());
 assert.equal(await resolveConsumerSession(db,requestWithCookie(null),{now:NOW+60}),null);
 db.user.status="disabled";
 assert.equal(await resolveConsumerSession(db,requestWithCookie(cookiePair(session)),{now:NOW+90}),null);
});

test("CSRF validation accepts only the matching random token",async()=>{
 const db=new SessionD1(),session=await createConsumerSession(db,IDENTITY,{now:NOW});
 const resolved=await resolveConsumerSession(db,requestWithCookie(cookiePair(session)),{now:NOW+1});
 assert.equal(await verifyConsumerCsrf(resolved,session.csrfToken),true);
 assert.equal(await verifyConsumerCsrf(resolved,"A".repeat(43)),false);
 assert.equal(await verifyConsumerCsrf(null,session.csrfToken),false);
});

test("logout revokes the server record and emits a clearing host cookie",async()=>{
 const db=new SessionD1(),session=await createConsumerSession(db,IDENTITY,{now:NOW});
 const request=requestWithCookie(cookiePair(session));
 assert.equal(await revokeConsumerSession(db,request,{now:NOW+2}),true);
 assert.equal(await resolveConsumerSession(db,request,{now:NOW+3}),null);
 assert.equal(await revokeConsumerSession(db,request,{now:NOW+4}),false);
 assert.equal(clearConsumerSessionCookie(),"__Host-mr_session=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0");
});
