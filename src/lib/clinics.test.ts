import assert from "node:assert/strict";
import { test } from "node:test";
import { clinicAt, findClinics, pathOf } from "./clinics.ts";
import { REGIONS } from "./regions.ts";

test("모든 의원에 서로 다른 주소가 있고, 그 주소는 같은 의원으로 돌아온다", () => {
  for (const r of REGIONS) {
    const paths = new Set(r.clinics.map((c) => pathOf(r, c[0] + c[1])));
    assert.equal(paths.size, new Set(r.clinics.map((c) => c[0] + c[1])).size, r.slug);
    for (const c of r.clinics.slice(0, 50)) {
      const got = clinicAt(r, decodeURIComponent(pathOf(r, c[0] + c[1])!.split("/")[2]))!;
      assert.equal(got[0] + got[1], c[0] + c[1]);
    }
  }
});

test("들은 이름으로 찾는다", () => {
  assert.equal(findClinics("셀피부과")[0].name, "셀피부과의원");
  assert.match(findClinics("닥터스피부과 광주신세계")[0].name, /^닥터스피부과의원/);
  assert.match(findClinics("연세의원 용인")[0].where, /용인/);
  assert.deepEqual([findClinics("ㅇ"), findClinics("세상에없는이름의원"), findClinics("")], [[], [], []]);
});
