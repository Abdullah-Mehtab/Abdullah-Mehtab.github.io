# ABOUTME: Puts a newly written house and its leaves where the page loads them, keeping what its table says about the pictures of the light that are there.
import json, os, shutil, sys
new, models = sys.argv[1:]; table = json.load(open(os.path.join(new, 'house.json'))); old = os.path.join(models, 'house.json')
was = json.load(open(old)) if os.path.exists(old) else {}; table['light'], table['even'] = was.get('light', [1, 1, 1, 1]), was.get('even', [0, 0, 0, 0])
json.dump(table, open(old, 'w'), separators=(',', ':')); [shutil.copy(os.path.join(new, f), models) for f in ('house.bin.gz', 'house-leaves.bin.gz')]
