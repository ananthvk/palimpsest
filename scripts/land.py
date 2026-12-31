# Moves the notes in handbook/inbox/ to the top of handbook/log.md and ticks finished wishes in handbook/requests.md.
# Usage: python3 scripts/land.py ["Exact title of a row" ...]
import sys,os,glob,re
ticks = sys.argv[1:]
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
L=open('handbook/log.md').read()
for f in sorted(glob.glob('handbook/inbox/*.md')):
    t=open(f).read().strip(); t=re.sub(r'^# ','## ',t); L=L.replace('\n## ','\n'+t+'\n\n## ',1); os.remove(f)
open('handbook/log.md','w').write(L)
s=open('handbook/requests.md').read()
for k in ticks:
    a=f'| [ ] | **{k}**'; assert a in s,k; s=s.replace(a,a.replace('[ ]','[x]'))
open('handbook/requests.md','w').write(s)
