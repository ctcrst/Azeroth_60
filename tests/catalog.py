"""Offline edition contracts for the art and collections. Run from the project root."""
import unittest, json
from pathlib import Path

class Archive(unittest.TestCase):
    def data(self, name):
        path = Path('data') / (name + '.json')
        self.assertTrue(path.exists(), f'{name} has not been collected')
        return json.loads(path.read_text())

    def test_every_vanilla_class_has_six_dungeon_and_raid_tiers(self):
        rows = self.data('sets')
        self.assertEqual(len({s['id'] for s in rows}),len(rows))
        for c in (1,2,3,4,5,7,8,9,11):
            targets={'T0':8,'T0.5':8,'T1':8,'T2':8,'T2.5':5,'T3':9}
            pick=[r for r in rows if r['cls']==c and r['tier'] in targets]
            self.assertEqual(len(pick),6)
            self.assertEqual({s['tier']:len(s['parts']) for s in pick},targets)
            for s in pick:
                self.assertTrue(s['name'] and s['en'] and s['ref'] and s['bonuses'],s)
                self.assertTrue(all(1<=n<=len(s['parts']) and desc for n,desc in s['bonuses']))
        self.assertEqual(next(s['name'] for s in rows if s['id']==523),'无畏')
        self.assertEqual(len([s for s in rows if s['tier']=='R12–13']),16)

    def test_each_class_has_both_twenty_player_collections(self):
        rows=self.data('sets')
        for tier in ('ZG','AQ20'):
            self.assertEqual(sorted(r['cls'] for r in rows if r['tier']==tier),[1,2,3,4,5,7,8,9,11])

    def test_real_items_cover_every_slot_and_legendary_arms(self):
        book=self.data('items')
        for r in self.data('sets'):
            for part in r['parts']:
                obj=book[str(part)]
                self.assertTrue(obj['name'] and obj['ref'] and obj['level'] and obj['slot'],obj)
                self.assertLessEqual(obj.get('req',0),60)
        for i in (19019,17182,22691,19364,18608,18713,17193,22736,18832,18803,17076,22632):
            self.assertTrue(book[str(i)]['stats'])
        self.assertIn('1.90',book['19019']['stats'])
        self.assertEqual(book['22418']['level'],88)

    def test_drop_routes_and_rank_swords(self):
        routes=self.data('loot')
        wanted={str(i) for s in self.data('sets') if s['tier'] in ('T0','T1','T2') for i in s['parts']}
        self.assertEqual(len(wanted),216);self.assertFalse(wanted-set(routes))
        self.assertTrue(all(routes[x]['source'] and routes[x]['refs'] for x in wanted))
        self.assertEqual(routes['16731']['place'],'scholo')
        self.assertEqual(routes['16963']['place'],'ony')
        self.assertEqual(routes['16962']['place'],'mc')
        self.assertTrue(set(['12584','16345']) <= set(self.data('items')))

    def test_armor_and_vanilla_only_tooltips(self):
        book=self.data('items')
        self.assertIn('800护甲',book['22418']['stats'])
        self.assertEqual(book['6975']['slot'],'双手 · 斧')
        self.assertNotIn('SoD',str(book))
        self.assertFalse([o['name'] for o in book.values() if not o['stats']])

    def test_objects_are_not_orphans(self):
        obj = {int(n) for n in self.data('items')}
        outfitted = {n for s in self.data('sets') for n in s['parts']}
        ranked = {n for pair in self.data('ranks') for n in pair}
        relics = self.data('relics')
        primary = {row['id'] for row in relics}
        variants = {n for row in relics for n in row['other']}
        self.assertFalse(obj - outfitted - ranked - primary - variants)
        self.assertEqual(obj - outfitted - ranked - primary, {22589,22630,22631})
        self.assertTrue(all(str(r['id']) in self.data('items') and r['source'] and r['story'] for r in relics))

if __name__=='__main__':unittest.main()
