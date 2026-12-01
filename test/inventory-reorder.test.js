import test from "node:test";
import assert from "node:assert/strict";
import {prepareInventoryReorder} from "../src/lib/inventory-reorder.js";

const balance={offerId:"second", warehouseId:"central", onHandQuantity:5, reservedQuantity:1,
  quarantineQuantity:1, reorderPointQuantity:3, reorderQuantity:2.75};
const options={suppliers:[{id:"supplier"}], warehouses:[{id:"central",merchantId:"seller"}],
  offers:[{id:"first",sku:"BLUE-M",merchantId:"other"},{id:"second",sku:"BLUE-M",merchantId:"seller",unitCost:125.25}]};
test("a low-stock row retains its exact offer, warehouse and decimal reorder quantity",()=>{
  const form=prepareInventoryReorder(balance, options);
  assert.equal(form.supplierId,"");assert.equal(form.warehouseId,"central");
  assert.deepEqual(form.items,[{offerId:"second",quantity:2.75,unitCost:125.25,taxRate:0}]);
});
test("out of stock without a policy asks for quantity rather than guessing",()=>{
  const form=prepareInventoryReorder({...balance,onHandQuantity:0,reorderPointQuantity:null,reorderQuantity:null},options);
  assert.equal(form.items[0].quantity,"");
});
test("recovered stock, inactive references and missing suppliers cannot silently start the wrong draft",()=>{
  assert.throws(()=>prepareInventoryReorder({...balance,onHandQuantity:12},options),/threshold/);
  assert.throws(()=>prepareInventoryReorder({...balance,offerId:"first"},options),/warehouse/);
  assert.throws(()=>prepareInventoryReorder({...balance,warehouseId:"inactive"},options),/warehouse/);
  assert.throws(()=>prepareInventoryReorder({...balance,offerId:"inactive"},options),/warehouse/);
  assert.throws(()=>prepareInventoryReorder(balance,{...options,suppliers:[]}),/supplier/);
});
