# Publishes only practicedesk/index.html + areas4.js on top of the current live version (Firebase Hosting REST API).
# Run in ~/hub on Cloud Shell: python3 /tmp/deploy_pd.py
import subprocess,json,gzip,hashlib,urllib.request,urllib.error,time,sys
tok=subprocess.check_output(['gcloud','auth','print-access-token']).decode().strip()
B='https://firebasehosting.googleapis.com/v1beta1'
def api(m,u,body=None,raw=None,ct='application/json'):
    d=raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    r=urllib.request.Request(u,data=d,method=m,headers={'Authorization':'Bearer '+tok,'Content-Type':ct,'x-goog-user-project':'rjd-hub'})
    try: t=urllib.request.urlopen(r).read()
    except urllib.error.HTTPError as e: print('HTTP',e.code,u,e.read()[:400]); sys.exit(1)
    return json.loads(t) if t else {}
sites=[s['name'].split('/')[-1] for s in api('GET',B+'/projects/rjd-hub/sites').get('sites',[])]
print('sites',sites)
site=None
for s in sites:
    try:
        cds=api('GET',f'{B}/projects/rjd-hub/sites/{s}/customDomains').get('customDomains',[])
        if any('hub.rjd7.com' in c.get('name','') for c in cds): site=s
    except SystemExit: pass
if not site: site=sites[0] if len(sites)==1 else None
if not site: print('Could not pick the site'); sys.exit(1)
print('site',site)
rel=api('GET',f'{B}/sites/{site}/releases?pageSize=1')['releases'][0]
src=rel['version']['name']; print('live version',src)
op=api('POST',f'{B}/sites/{site}/versions:clone',{'sourceVersion':src,'finalize':False})
while not op.get('done'): time.sleep(2); op=api('GET',f'{B}/{op["name"]}')
if 'error' in op: print(op['error']); sys.exit(1)
ver=op['response']['name']; print('new version',ver)
files={'/practicedesk/index.html':'public/practicedesk/index.html','/practicedesk/areas4.js':'public/practicedesk/areas4.js'}
hs={}; blobs={}
for p,f in files.items():
    gz=gzip.compress(open(f,'rb').read()); h=hashlib.sha256(gz).hexdigest(); hs[p]=h; blobs[h]=gz
r=api('POST',f'{B}/{ver}:populateFiles',{'files':hs})
for h in r.get('uploadRequiredHashes',[]): api('POST',r['uploadUrl']+'/'+h,raw=blobs[h],ct='application/octet-stream')
api('PATCH',f'{B}/{ver}?update_mask=status',{'status':'FINALIZED'})
api('POST',f'{B}/sites/{site}/releases?versionName={ver}',{'message':'Practice Desk: four work areas'})
print('DEPLOYED OK')
