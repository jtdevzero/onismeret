import test from 'node:test';
import assert from 'node:assert/strict';
import {professionalCost} from '../js/core/professional.js';
test('batch costing and pricing',()=>{
 const c=professionalCost({ingredientCost:900,portions:10,yieldRate:.9,overhead:1000,labor:2000,foodCostRate:.25,vatRate:.2});
 assert.equal(c.ingredients,10000);
 assert.equal(c.total,13000);
 assert.equal(c.costPerServing,1300);
 assert.equal(c.netPrice,4000);
 assert.equal(c.grossPrice,4800);
 assert.equal(c.contribution,2700);
});
test('price covers modeled cost even if target food cost is high',()=>{
 const c=professionalCost({ingredientCost:100,portions:1,overhead:1000,foodCostRate:.5});
 assert.equal(c.netPrice,1100);
});
test('invalid input rejected',()=>{
 for(const patch of [{portions:0},{yieldRate:0},{foodCostRate:0},{labor:-1},{ingredientCost:NaN}])assert.throws(()=>professionalCost({ingredientCost:100,...patch}),RangeError);
});
