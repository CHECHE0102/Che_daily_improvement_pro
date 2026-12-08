"""End-to-end tests for the proofreading files consumed by the two scheduled jobs."""

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("make_review_pack.py")
DAY = "2026-12-08"


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data), encoding="utf-8")


class ReviewPackTests(unittest.TestCase):
    def test_world_text_questions_and_new_glossary_are_exported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            script = root / SCRIPT.name
            shutil.copyfile(SCRIPT, script)
            world_id = f"{DAY}-world"
            region_id = f"{DAY}-tw-1"

            def article(aid, **extra):
                write_json(root / "articles" / f"{aid}.json", {
                    "id": aid, "date": DAY, "title": f"Title for {aid}", **extra,
                })

            article(DAY, rank=1)
            article(region_id, region="TW", rank=1)
            article(f"{DAY}-world-extra")
            article(world_id, world=True, rank=1, topic="International",
                    levels={"A2": {"paragraphs": ["World test sentence."]}},
                    gloss={
                        "new": {"base": "bridge", "pos": "n.", "zh": "橋"},
                        "old": {"base": "river", "pos": "n.", "zh": "河"},
                    })
            write_json(root / "reason" / f"{DAY}.json", {"items": {world_id: [
                {"type": "main", "q": "What is the World article about?",
                 "opts": ["A bridge", "A river"], "a": 0, "exp": "The article mentions a bridge."},
            ]}})
            # Same-day ledger entries are included on a rerun; earlier entries stay deduplicated.
            (root / "review-seen-words.tsv").write_text(
                f"bridge|n.|橋\t{DAY}\nriver|n.|河\t2026-12-07\n", encoding="utf-8")

            subprocess.run([sys.executable, str(script), "out", "1"],
                           cwd=root, check=True, capture_output=True, text=True)
            out = root / "out"

            def read(relative_path):
                return (out / relative_path).read_text(encoding="utf-8")

            combined = read("today-text.md")
            self.assertIn(f"# {world_id}  (World)", combined)
            for body in (combined, read(f"{DAY}/{world_id}.md")):
                self.assertIn(f"# {world_id}  (World)", body)
                self.assertIn("A2 P1 S1: World test sentence.", body)
                self.assertIn("Q1 [main]: What is the World article about?", body)
            for path in (f"{DAY}/index.md", "latest.md"):
                index = read(path)
                self.assertIn("3 articles.", index)
                self.assertIn(f"{world_id} (World, International)", index)
                self.assertNotIn(f"{DAY}-world-extra", index)
            headers = [f"# {DAY}  (Ireland national)", f"# {world_id}  (World)",
                       f"# {region_id}  (region TW)"]
            national, world, region = (combined.index(h) for h in headers)
            self.assertLess(national, world)
            self.assertLess(world, region)
            for path in ("today-words.md", f"{DAY}/words-new-1.md"):
                words = read(path)
                self.assertIn(f"{world_id}:new | bridge", words)
                self.assertNotIn(f"{world_id}:old", words)


if __name__ == "__main__":
    unittest.main()
