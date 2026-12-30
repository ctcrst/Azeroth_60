import json, unittest
from PIL import Image, ImageStat
from pathlib import Path

class Plates(unittest.TestCase):
    def test_ink_map_full_resolution_and_ocean_bleed(self):
        p=Path('plates/atlas.webp')
        self.assertTrue(p.is_file(),'illustrated atlas has not been drawn')
        im=Image.open(p).convert('RGB');w,h=im.size
        self.assertGreaterEqual(w,3000);self.assertAlmostEqual(w/h,1600/1100,places=2)
        self.assertGreater(min(ImageStat.Stat(im).stddev),25)
        self.assertLess(im.getpixel((w//2,45))[0],110)
        self.assertGreater(im.getpixel((int(w*.31),int(h*.54)))[0],71)

    def test_lit_panoramas(self):
        for name in 'stormwind elwynn dusk barrens orgrimmar ironforge thunder darnassus undercity plague jungle harbor blackrock frost sand mc bwl aq naxx darrow'.split():
            with self.subTest(name=name):
                path=Path('plates')/(name+'.webp')
                self.assertTrue(path.is_file(),name)
                im=Image.open(path).convert('RGB');self.assertGreaterEqual(im.width,900)
                self.assertGreater(max(ImageStat.Stat(im).stddev),26)

    def test_gear_plates_are_unique_and_unclipped(self):
        items=json.loads(Path('data/sets.json').read_text());visuals=set()
        for obj in items:
            if obj['tier'] in ('ZG','AQ20'):continue
            file=Path('plates/armory')/f"{obj['id']}.webp"
            self.assertTrue(file.exists(),obj['name'])
            pic=Image.open(file).convert('RGBA');x1,y1,x2,y2=pic.getbbox()
            self.assertGreater(min(x1,y1,pic.width-x2,pic.height-y2),0,obj['name'])
            self.assertGreater(y2-y1,pic.height*.72)
            visuals.add(file.read_bytes())
        self.assertEqual(len(visuals),70)

if __name__=='__main__':unittest.main()
