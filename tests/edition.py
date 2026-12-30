import json, unittest, re, base64, html
from pathlib import Path

class Edition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.path=Path('index.html')
        cls.text=cls.path.read_text() if cls.path.exists() else ''

    def test_single_book(self):
        self.assertTrue(self.path.exists(), 'missing standalone book')
        self.assertTrue('魔兽世界' in self.text and '<!doctype html>' in self.text.lower())
        self.assertTrue('Content-Security-Policy' in self.text and "connect-src 'none'" in self.text)
        self.assertFalse(re.search(r'<(?:script|link|img|audio|source)\b[^>]*(?:src|href)="(?!data:|\$\{)',self.text))
        self.assertTrue('SIL OPEN FONT LICENSE' in self.text.upper() and 'MIT License' in self.text)
        self.assertLess(self.path.stat().st_size,23000000)
        self.assertGreaterEqual(self.text.count('data:font/woff2'),3)
        self.assertGreaterEqual(self.text.count('data:image/webp'),99)
        self.assertTrue('<script type="application/json" id="keepsake"></script>' in self.text)
        self.assertFalse('data:audio/' in self.text)
        for term in ['外域','燃烧的远征','巫妖王之怒','血精灵','德莱尼','符文铭刻','探索赛季','诺森德','破碎群岛','/Users/']:
            self.assertFalse(term in self.text,term)

    def test_manifest(self):
        snippet=re.search(r'<script type="application/json" id="archive">(.*?)</script>',self.text,re.S)
        self.assertTrue(snippet,'archive missing');book=json.loads(snippet[1]);refs=book['refs']
        def walk(node):
            if isinstance(node,list):
                for sub in node:walk(sub)
            if isinstance(node,dict):
                for key,val in node.items():
                    if key=='refs' and isinstance(val,list):
                        for i in val:self.assertIn(str(i),refs)
                    elif key=='ref':self.assertIn(str(val),refs)
                    else:walk(val)
        walk(book)
        self.assertTrue(all(r['url'].startswith('https://') and r['label'] for r in refs.values()))
        self.assertGreaterEqual(len(book['items']),720)
        self.assertEqual(len(book['loot']),582)
        self.assertEqual(len(book['ranks']),21)
        for row in book['ranks']:
            self.assertTrue(book['items'][str(row[0])]['name'].startswith('大元帅'))
            self.assertTrue(book['items'][str(row[1])]['name'].startswith('高阶督军'))
        self.assertEqual(len({n for a in book['ranks'] for n in a}),42)
        self.assertTrue(all(k in book['items'] for k in book['loot']))
        self.assertTrue(all(Path('plates',a['art']+'.webp').exists() for a in book['places']+book['acts']+book['tales']))

if __name__=='__main__':unittest.main()
