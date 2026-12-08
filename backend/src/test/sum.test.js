import sum from "../demo/sum.js"

import {expect, test, describe} from '@jest/globals';

describe(" This is complete set to test addition function",()=>{
    test('adds 1 + 2 to equal 3', () => {
  expect(sum(1, 2)).toBe(3);
});

test('add 8+2 to equal 10',()=>{
    expect(sum(8,2)).toBe(10);
});


})
