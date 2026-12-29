import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";

// Yoga PDFs revised 2026-12-29: certification stated as Certificado de Profesionalidad AFDA0311 Instrucción en Yoga.
// Previously the verified copies from GracianB/GracianB PR #48, commit 5524b57.
// Update a digest intentionally when the source document is revised.
const pdfs=Object.freeze([
 {path:"assets/CV_Gracian_Baena_Yoga_EN.pdf",sha256:"60d8fe6db937f4d85d90f2d0751ae9ce8f7e924cd754c07bc1401073ee0b8b29",bytes:230531},
 {path:"assets/CV_Gracian_Baena_Yoga_ES.pdf",sha256:"850a14f07802304a24257806ccdc6146f2798f32175e0b1866af5633a611228c",bytes:229611},
 {path:"Gracian_Baena_Cover_Letter_Yoga_EN.pdf",sha256:"05061b64780112f105bf48eef6794478180d3ad379b1d3b394084674ec4c0ffe",bytes:200803},
 {path:"Gracian_Baena_Carta_Yoga_ES.pdf",sha256:"9e344843d7c2a86b5000b94071dd389cc4d3c2709cb1e30445212b2e1f4256aa",bytes:201893}
]);
const homepage=await readFile(new URL("../index.html",import.meta.url),"utf8");
for(const doc of pdfs){
 test("Yoga PDF is byte-for-byte the verified P1 publication: "+doc.path,async()=>{
  const data=await readFile(new URL("../"+doc.path,import.meta.url));
  assert.equal(data.length,doc.bytes,"Unexpected Yoga PDF size");
  assert.equal(data.subarray(0,5).toString("ascii"),"%PDF-");
  assert.equal(createHash("sha256").update(data).digest("hex"),doc.sha256);
  assert.ok(homepage.includes("./"+doc.path),"PDF must remain reachable via the existing home link");
 });
}
