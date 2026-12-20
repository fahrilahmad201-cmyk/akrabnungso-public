import test from 'node:test';
import assert from 'node:assert/strict';
import {frontalDescriptor} from '../src/faceSamples.ts';
const sample=(x,yaw)=>({descriptor:Array.from({length:128},(_,i)=>i===0?x:0),yaw});
test('turned frames do not pull identity descriptor toward their average',()=>{
 assert.deepEqual(frontalDescriptor([sample(1,0),sample(1.02,.02),sample(.8,.2),sample(.8,.22),sample(1,0),sample(.98,-.02)]),sample(1,0).descriptor);
});
test('insufficient frontal samples and inconsistent identities are rejected',()=>{
 assert.throws(()=>frontalDescriptor([sample(1,0),sample(.9,.2)]),/lurus/);
 assert.throws(()=>frontalDescriptor([sample(1,0),sample(1,0),sample(0,.2)]),/Wajah berubah/);
});
