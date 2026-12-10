import sum from "../demo/sum.js"

import {expect, test, describe} from '@jest/globals';

describe(" This is complete set to test addition function",()=>{
    test('adds 1 + 2 to equal 3', () => {
  expect(sum(1, 2)).toBe(3);
});

test('add 8+2 to equal 10',()=>{
    expect(sum(8,2)).toBe(10);
});

test('add 5 + -1 to equal 4',()=>{
    expect(sum(5,-1)).toBe(4);
});


test('add 2+6 to equal 8',()=>{
    expect(sum(2,6)).toBe(8);
});

test('add 0+6 to equal 6',()=>{
    expect(sum(0,6)).toBe(6);
});

test('add 7+ -5 to equal 2',()=>{
    expect(sum(7,-5)).toBe(2);
});

})
