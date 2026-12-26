# ABOUTME: Puts a newly written house and its leaves where the page loads them, keeping the brightness table of the light picture that is there.
import json, os, shutil, sys
new, models = sys.argv[1:]; table = json.load(open(os.path.join(new, 'house.json'))); old = os.path.join(models, 'house.json')
table['light'] = json.load(open(old)).get('light', [1, 1, 1, 1]) if os.path.exists(old) else [1, 1, 1, 1]
json.dump(table, open(old, 'w'), separators=(',', ':')); [shutil.copy(os.path.join(new, f), models) for f in ('house.bin.gz', 'house-leaves.bin.gz')]
