import json,unittest,re
from pathlib import Path

class Folio(unittest.TestCase):
    def entries(self,name):
        path=Path('data')/(name+'.json')
        self.assertTrue(path.is_file(),name+' missing from printed folio')
        rows=json.loads(path.read_text());self.assertEqual(len(rows),len({row['id'] for row in rows}));return rows

    def test_world(self):
        rows=self.entries('places');self.assertGreaterEqual(len(rows),45)
        self.assertEqual(len({(r['x'],r['y']) for r in rows}),len(rows))
        for row in rows:
            self.assertTrue(0<row['x']<1600 and 0<row['y']<1100)
            for k in ('name','en','memory','hook','story','sound','type','area'):self.assertTrue(row[k])
            self.assertTrue(Path(f'plates/{row["art"]}.webp').exists())
        self.assertEqual(len([p for p in rows if p['type']=='主城']),6)
        self.assertTrue({'荆棘谷','黑石山','十字路口','铁炉堡','暴风城','达隆郡','安其拉之门','纳克萨玛斯'}<={r['name'] for r in rows})

    def test_expedition(self):
        places={p['id'] for p in self.entries('places')}; instances=self.entries('instances')
        self.assertEqual(len([x for x in instances if x['group']<=10]),20)
        self.assertEqual({x['id'] for x in instances if x['group']>10},{'mc','bwl','ony','zg','aq20','aq40','naxx'})
        self.assertTrue(all(x['place'] in places and x['memory'] and x['key'] and x['refs'] for x in instances))
        acts=self.entries('acts');self.assertEqual(len(acts),5)
        self.assertEqual([len(a['bosses']) for a in acts[1:]],[10,8,9,15])
        self.assertEqual([len(a['roles']) for a in acts],[3]*5)
        self.assertEqual(len(set(b['area'] for b in acts[-1]['bosses'])),5)
        self.assertTrue(all(k in {x['id'] for x in instances} for a in acts for k in a['instances']))

    def test_exhibits(self):
        wc=self.entries('classes');self.assertEqual({c['id'] for c in wc},{1,2,3,4,5,7,8,9,11})
        items=json.loads(Path('data/items.json').read_text());ex=self.entries('relics')
        self.assertGreaterEqual(len(ex),25)
        self.assertTrue({19019,17182,22691,19364,18608,18713,22632,6975}<={r['id'] for r in ex})
        self.assertTrue(all(str(r['id']) in items and r['source'] and r['story'] for r in ex))
        self.assertTrue(all(str(key) in items for row in ex for key in row['other']))
        notes=self.entries('tales');self.assertGreaterEqual(len(notes),12)

    def test_story_spreads(self):
        quests=self.entries('quests');world={p['id'] for p in self.entries('places')}
        self.assertTrue({'fordring','darrow','gong','marshal','rexxar','bow','staff','charger','axe'}<={q['id'] for q in quests})
        self.assertEqual({q['cls'] for q in quests if q['cls']},{1,2,3,4,5,7,8,9,11})
        for q in quests:
            self.assertGreaterEqual(len(q['steps']),3,q['id']);self.assertTrue(q['refs'])
            for page in q['steps']:
                self.assertIn(page['place'],world)
                self.assertGreaterEqual(len(page['body']),39)
                self.assertTrue(page['detail'] and page['speaker'])

if __name__=='__main__':unittest.main()
