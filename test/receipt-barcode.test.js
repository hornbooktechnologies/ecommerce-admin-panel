import test from "node:test";
import assert from "node:assert/strict";
import {matchReceiptBarcode, receiptOfferLabel} from "../src/lib/receipt-barcode.js";

const one={id:"offer",productName:"Shirt",colorName:"Blue",sizeName:"M",sku:"T1",barcode:"00Ab",storeName:"Main"};
test("receipt scans preserve leading zeros and case, with no SKU fallback",()=>{
  assert.equal(matchReceiptBarcode([one],"00Ab").offer,one);
  for(const input of ["Ab","00ab","T1","00Ab "]) assert.deepEqual(matchReceiptBarcode([one],input),{state:"missing"});
  assert.equal(matchReceiptBarcode([{barcode:null}]," ").state,"empty");
});
test("match only an unambiguous offer among the warehouse's eligible choices",()=>{
  assert.deepEqual(matchReceiptBarcode([],"00Ab"),{state:"missing"});
  assert.deepEqual(matchReceiptBarcode([one,{...one,id:"other"}],"00Ab"),{state:"ambiguous"});
  assert.equal(receiptOfferLabel(one),"Shirt · Blue / M · T1 · Main");
});
