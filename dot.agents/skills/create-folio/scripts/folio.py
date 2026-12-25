"""Print normalized PDF line boxes, or build a local Folio from authored JSON."""
import argparse
import html
import json
from pathlib import Path
import re
import shutil
import tempfile
import pymupdf as pdf

ASSETS = Path(__file__).resolve().parents[1] / "assets"


def inspect(doc):
    for n, page in enumerate(doc, 1):
        scale = 612 / page.rect.width
        print(f"Page {n} 612 x {page.rect.height*scale:.2f} (left top right bottom)")
        for block in page.get_text("dict", flags=pdf.TEXTFLAGS_TEXT)["blocks"]:
            for line in block.get("lines", []):
                rect = pdf.Rect(line["bbox"]) * page.rotation_matrix
                print(*(round(x*scale, 1) for x in rect), "".join(s["text"] for s in line["spans"]))


def require(ok, message):
    if not ok:
        raise ValueError(message)


def validate(d):
    def fields(row, names):
        for name in names.split():
            require(isinstance(row.get(name), str) and row[name].strip(), f"Missing {name} in {row}")
    def box(row):
        p = row["page"]
        last = row.get("toPage", p)
        require(type(p) is int and type(last) is int and 0 < p <= last < len(d["heights"]) and
                0 <= row["from"] <= d["heights"][p]+0.1 and 0 <= row["to"] <= d["heights"][last]+0.1 and
                (p < last or row["from"] < row["to"]), f"Invalid passage {row}")
        left, right = row.get("bounds", d["margins"])
        require(0 <= left < right <= 612, "Invalid horizontal bounds")
    c = d["cover"]
    fields(c, "title authors source question context answer")
    box(c)
    def citations(text):
        for line in re.split(r"\$\$[^$]+\$\$|\$[^$]+\$", text):
            for group in re.findall(r"\[(\d+(?:,\s*\d+)*)(?:,\s*[^\d\]][^\]]*)?\]", line):
                require(all(1<=int(i)<=len(d["references"]) for i in group.split(",")), "Unknown citation "+group)
    if "story" in c:
        require(isinstance(c["story"], list) and len(c["story"])==3, "The cover story has exactly three stages")
        fields(c, "abstract")
        citations(c["abstract"])
        for stage in c["story"]:
            fields(stage, "title text")
            citations(stage["text"])
    scenes = d["scenes"]
    require(scenes, "Add at least one scene")
    starts = [i for i, name in d["groups"]]
    require(starts and starts[0]==0 and starts==sorted(set(starts)) and starts[-1]<=len(scenes)
            and all(type(i) is int for i in starts), "Invalid group starts")
    ids, labels, keys = set(), set(), {"cover"}
    for r in d["results"]:
        fields(r, "id label plain")
        box(r)
        require(re.fullmatch(r"[a-zA-Z0-9_.-]+",r["id"]) and r["id"] not in ids and r["label"] not in labels, "Check result IDs and labels")
        ids.add(r["id"])
        labels.add(r["label"])
    for r in d["results"]:
        for key in ("uses", "terms"):
            links = r.get(key, [])
            require(isinstance(links, list) and r["id"] not in links and all(i in ids for i in links),
                    f"Check {key} of result {r['id']}")
    # Arrows in the results graph must lead somewhere: no circular dependencies.
    uses = {r["id"]: set(r.get("uses", [])) for r in d["results"]}
    cited = set().union(*uses.values())
    for r in d["results"]:
        if uses[r["id"]] or r["id"] in cited:
            fields(r, "name")
    while uses:
        ready = [i for i, u in uses.items() if not u & uses.keys()]
        require(ready, "Circular uses among results "+", ".join(uses))
        for i in ready:
            del uses[i]
    for b in d["references"]:
        fields(b, "a t v role")
    for s in scenes:
        fields(s, "key label location title intro answer takeaway")
        box(s)
        require(s["key"] not in keys, "Duplicate scene key")
        keys.add(s["key"])
        if "result" in s:
            require(s["result"] in ids, "Unknown result "+s["result"])
            fields(next(r for r in d["results"] if r["id"]==s["result"]), "formal")
        citations(s["intro"]+" "+s["answer"])
        if "aside" in s:
            a = s["aside"]
            fields(a, "after ask body")
            found = [t for t in (s["intro"], s["answer"]) if a["after"] in t]
            require(len(found)==1 and found[0].count(a["after"])==1,
                    f"The words in `after` must occur once in the intro or answer of scene {s['key']}")
            require(found[0][:found[0].index(a["after"])+len(a["after"])].count("$")%2==0,
                    f"The aside of scene {s['key']} would open inside a formula")
            citations(a["body"])
    for p,x,y,w,h,i in d.get("links",[]):
        require(1<=i<=len(d["references"]) and 0<p<len(d["heights"]) and
                x>=0 and y>=0 and w>0 and h>0 and x+w<=612.1 and y+h<=d["heights"][p]+.1,"Invalid printed citation")


def build(doc, source, data, target, *, back_arrow=False):
    data["heights"] = [0]+[612*p.rect.height/p.rect.width for p in doc]
    validate(data)
    require(not target.exists(), "Choose a new output directory")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        out = Path(tmp)/"reading"
        shutil.copytree(ASSETS, out)
        shutil.copyfile(source, out/"paper.pdf")
        title = html.escape(" ".join(data["cover"]["title"].split()))
        index = out/"folio.html"
        arrow = ('\n <a class="home" href="../index.html" aria-label="All folios" '
                 'title="All folios">←</a>') if back_arrow else ""
        index.write_text(index.read_text().replace("{{BACK_ARROW}}", arrow).replace("{{TITLE}}", title))
        (out/"edition.js").write_text("const edition = "+json.dumps(data,ensure_ascii=False,indent=2)+";\n")
        (out/"print").mkdir()
        for i,page in enumerate(doc,1):
            z = 1836/page.rect.width
            page.get_pixmap(matrix=pdf.Matrix(z,z)).save(out/"print"/f"{i:02}.png")
        out.rename(target)
    print((target/"folio.html").resolve())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf",type=Path)
    parser.add_argument("edition",type=Path,nargs="?")
    parser.add_argument("output",type=Path,nargs="?")
    parser.add_argument("--back-arrow", action=argparse.BooleanOptionalAction, default=False,
                        help="Add a top-left arrow to ../index.html when building (default off)")
    args = parser.parse_args()
    with pdf.open(args.pdf) as doc:
        if args.edition and args.output:
            build(doc,args.pdf,json.loads(args.edition.read_text()),args.output,back_arrow=args.back_arrow)
        elif not args.edition and not args.output:
            inspect(doc)
        else:
            parser.error("Pass a PDF alone or PDF, edition JSON and output directory")
