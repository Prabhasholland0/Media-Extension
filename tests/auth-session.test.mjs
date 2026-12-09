import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('concurrent connection and retry reuse one persistent auth client',async()=>{
 let created=0,options;
 const source=readFileSync(new URL('../dist/api.js',import.meta.url),'utf8')
  .replace(/^import [^\n]*\n/,'const SUPABASE_URL="https://example.supabase.co",SUPABASE_PUBLISHABLE_KEY="test";\n')
  .replaceAll('export ','').replace("import('./vendor/supabase.js')",'loadVendor()');
 const context=vm.createContext({loadVendor:async()=>({createClient:(url,key,config)=>{created++;options=config;return {auth:{}};}})});
 vm.runInContext(source,context);
 const clients=await Promise.all([context.connect(),context.connect(),context.connect()]);
 assert.equal(created,1);
 assert.equal(clients[0],clients[1]);
 assert.equal(await context.connect(),clients[0]);
 assert.equal(options.auth.persistSession,true);
 assert.equal(options.auth.autoRefreshToken,true);
 assert.equal(options.auth.detectSessionInUrl,true);
});

test('reset email delivery errors do not look like a connection problem',()=>{
 const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 const context=vm.createContext({});
 vm.runInContext(source.split('\n').find(line=>line.startsWith('function authRequestError(')),context);
 assert.match(context.authRequestError({code:'email_address_not_authorized'}),/delivery is unavailable/);
 assert.match(context.authRequestError({status:429}),/Too many email requests/);
 assert.match(context.authRequestError({code:'session_not_found'},true),/expired/);
 assert.equal(source.includes('db.auth.signOut()'),false);
 assert.ok(source.includes("signOut({scope:'global'})"),'password reset must retain global revocation');
});
