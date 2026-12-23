"""건강보험심사평가원 '전국 병의원 및 약국 현황' ZIP에서 앱이 쓰는 칸만 뽑아 src/data/clinics.json을 만든다.

  python3 tools/build-clinics.py <받은 ZIP> <GenRank.com /regions 응답 JSON> <자료 기준 월, 예: 2026-09>

ZIP은 공공데이터포털(https://www.data.go.kr/data/15051059/fileData.do)에서 로그인 없이 받는다. 분기마다 새로 나온다.
"""
import csv, io, json, re, sys, zipfile

zip_path, regions_path, as_of = sys.argv[1:4]
LEAF = "services-health-dermatology"
KINDS = ("의원", "병원", "종합병원", "상급종합")

archive = zipfile.ZipFile(zip_path)
def rows(word):
    # 파일 이름의 한글이 깨져 나오는 ZIP이라 cp437 → cp949로 되돌려 찾는다
    for info in archive.infolist():
        name = info.filename if info.flag_bits & 0x800 else info.filename.encode("cp437").decode("cp949")
        if word in name:
            return csv.DictReader(io.TextIOWrapper(archive.open(info), "cp949", errors="replace"))
    raise SystemExit(f"ZIP에 '{word}' 파일이 없습니다")

specialists = {r["암호화요양기호"]: int(r["과목별 전문의수"] or 0) for r in rows("진료과목정보") if r["진료과목코드명"] == "피부과"}
clinics = [r for r in rows("병원정보서비스") if r["종별코드명"] in KINDS and r["암호화요양기호"] in specialists]

# 이름 규칙이 자료에서도 맞는지: '의원'만 센다(병원급은 이름 짓는 법이 달라 뺀다)
def share(group):
    return {"total": len(group), "withSpecialist": sum(specialists[r["암호화요양기호"]] > 0 for r in group)}
offices = [r for r in clinics if r["종별코드명"] == "의원"]
facts = {"named": share([r for r in offices if "피부과" in r["요양기관명"]]), "unnamed": share([r for r in offices if "피부과" not in r["요양기관명"]])}

# 지역: 시도와 시군구 칸을 모두 맞춘다. 광주와 전남은 자료에서 '전남광주' 한 칸으로 합쳐지는 중이라 둘 다 본다.
SIDO = {"광주광역시": ("광주", "전남광주"), "전라남도": ("전남", "전남광주"), "충청남도": ("충남",), "충청북도": ("충북",), "경상남도": ("경남",), "경상북도": ("경북",), "세종특별자치시": ("세종시",)}
def sido(name):
    return SIDO.get(name) or (re.sub(r"(특별자치도|특별시|광역시|도)$", "", name),)

def in_region(r, region, parent):
    big, small = r["시도코드명"], r["시군구코드명"]
    if region["level"] == "sido":
        name = region["name_ko"]
        if big not in sido(name):
            return False
        return big != "전남광주" or small.startswith("광주")
    if big not in sido(parent["name_ko"]):
        return False
    words = region["name_ko"].split()
    city = re.sub(r"시$", "", words[0]) if len(words) > 1 or words[0].endswith("시") else ""
    if len(words) > 1:  # 성남시 분당구 → 성남분당구
        return small == city + words[1]
    if city:  # 창원시 → 창원성산구 …, 아산시 → 아산시
        return small == words[0] or re.fullmatch(re.escape(city) + r".+구", small) is not None
    prefix = "" if big == "서울" else "광주" if big in ("광주", "전남광주") else big
    return small in (words[0], prefix + words[0])  # 부산진구처럼 이미 시 이름으로 시작하는 구가 있다

published = json.load(open(regions_path))["regions"]
by_id = {r["id"]: r for r in published}
regions = []
for region in published:
    if not any(l["key"] == LEAF and l["published"] for l in region["leaves"]):
        continue
    parent = by_id.get(region["parent_id"])
    found = [r for r in clinics if in_region(r, region, parent)]
    assert found, f"{region['slug']} {region['name_ko']}: 맞는 의원이 없습니다"
    regions.append({
        "slug": region["slug"], "id": region["id"], "name": region["name_ko"], "sido": parent["name_ko"] if parent else None,
        # 이름, 주소, 전화, 의사 수, 피부과 전문의 수, 종별
        "clinics": sorted([r["요양기관명"], r["주소"], r["전화번호"], int(r["총의사수"] or 0), specialists[r["암호화요양기호"]], r["종별코드명"]] for r in found),
    })

head = json.dumps({"asOf": as_of, "facts": facts}, ensure_ascii=False)[:-1]
body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in regions)
open("src/data/clinics.json", "w").write(f'{head}, "regions": [\n{body}\n]}}\n')
print("지역", len(regions), "이름 규칙", facts)
print(" · ".join(f"{r['slug']} {len(r['clinics'])}" for r in regions))
