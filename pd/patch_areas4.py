# Run inside ~/hub/public/practicedesk : python3 patch_areas4.py
import sys
p='index.html'; s=open(p).read()
if 'areas4.js' in s: print('already patched'); sys.exit(0)
a='h("label",{class:"chk",for:"c-tax"},h("input",{id:"c-tax",type:"checkbox",checked:!!s.tax}),"Tax"),'
b='services:{acc:g("c-acc").checked,sec:g("c-sec").checked,tax:g("c-tax").checked}'
c='Object.entries({acc:"Accounting",sec:"Secretarial",tax:"Tax"})'
d='<script src="cosec-reg.js'
for x in (a,b,c,d): assert s.count(x)==1, 'not found: '+x[:40]
s=s.replace(a,a+'\n      h("label",{class:"chk",for:"c-aud"},h("input",{id:"c-aud",type:"checkbox",checked:!!s.aud}),"Audit"),')
s=s.replace(b,'services:{acc:g("c-acc").checked,sec:g("c-sec").checked,tax:g("c-tax").checked,aud:!!(g("c-aud")&&g("c-aud").checked)}')
s=s.replace(c,'Object.entries({acc:"Accounts",tax:"Tax",aud:"Audit",sec:"Secretarial"})')
i=s.index(d); j=s.index('</script>',i)+len('</script>')
s=s[:j]+'\n<script src="areas4.js?v=1"></script>'+s[j:]
open(p,'w').write(s); print('patched OK')
