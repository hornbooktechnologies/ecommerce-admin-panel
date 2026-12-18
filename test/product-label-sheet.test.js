import test from "node:test";
import assert from "node:assert/strict";
import {variantLabel, labelDocument, validCopies} from "../src/lib/product-label-sheet.js";

const product = {name:"<Shirt & Co>"};
const row = variantLabel(product,{id:"v",sku:"S01",colorName:"Blue",sizeName:"M",barcode:"123456"});

test("Code 128-C encodes 12, 34, 56 with checksum 44 and stop",()=>{
  const widths=["211232","112232","131123","331121","132131","2331112"];
  const bits=widths.map(s=>Array.from(s,(digit,i)=>(i%2?"0":"1").repeat(Number(digit))).join("")).join("");
  assert.equal(row.bars,bits);
  assert.equal(row.description,"Blue / M");
  assert.equal(variantLabel(product,{barcode:"000123"}).barcode,"000123");
});
test("missing and unsuitable data are excluded without inventing a barcode",()=>{
  for(const barcode of [null," ", "é","A".repeat(60)]) {
    const bad=variantLabel(product,{sku:"fallback",barcode});
    assert.ok(bad.issue);
    assert.throws(()=>labelDocument([bad]));
  }
});
test("sheet keeps leading zeros, escapes catalog text and paginates copies",()=>{
  const html=labelDocument([{...row,copies:11}]);
  assert.equal(html.match(/<article>/g).length,11);
  assert.equal(html.match(/<section>/g).length,2);
  assert.match(html,/&lt;Shirt &amp; Co&gt;/);
  assert.doesNotMatch(html,/<Shirt/);
  assert.match(html,/M10 0/);
});
test("print limits and invalid quantities",()=>{
  for(const n of ["",0,-3,1.5,100]) assert.equal(validCopies(n),false);
  assert.equal(validCopies("2"),true);
  assert.throws(()=>labelDocument([]));
  assert.throws(()=>labelDocument(Array(3).fill({...row,copies:99})));
});
