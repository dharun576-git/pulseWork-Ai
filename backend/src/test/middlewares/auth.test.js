import requireAuth from "../../middlewares/auth.js";
import{expect, test, describe, beforeAll} from "@jest/globals"

describe("Testing Authentication requirement middleware",()=>{
    let req;
    let res;
    let next;
    beforeAll(()=>{
        req=jest.fn();
        res=jest.fn();
        next=jest.fn().getMockImplementation();
    });
      
    test('Auth head is missing',()=>{
        requireAuth(req,res,next);
        expect(res.status).toBe(401);
        expect(res.message).toHaveBeenCalledWith("Login required");
    })

})