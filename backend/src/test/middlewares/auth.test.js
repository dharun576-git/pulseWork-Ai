import requireAuth from "../../middlewares/auth.js";
import{expect, test, describe, beforeAll, jest} from "@jest/globals"

describe("Testing Authentication requirement middleware",()=>{
    let req;
    let res;
    let next;
    beforeAll(()=>{
        res={
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };
    next=jest.fn();

    })
    req={
        headers:{}
    }
    
      
    test('Auth head is missing',()=>{
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login required"});
        expect(next).not.toHaveBeenCalled();
    })

      
    test('Auth token is invalid',()=>{
         req={
           headers:{
            authorization:"dharundharun"
           }
       }
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login required"});
        expect(next).not.toHaveBeenCalled();
    })


     
     test('Auth token structure is valid but token is invalid',()=>{
         req={
        headers:{
            authorization:"Bearer dharundharun"
        }
      }
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message :"Invalid or expired token "});
        expect(next).not.toHaveBeenCalled();
    })

    test('Auth token  is valid',()=>{
        let token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjEyMmM5YjczYzZjYzc0YzY1ZTU3ZGYiLCJyb2xlIjoibWVtYmVyIiwiaWF0IjoxNzk2NzIzMjk5LCJleHAiOjE3OTY4MDk2OTl9.sPRXnWp1ssFW3cHSKg2UMAjxUu0mDaNPiQFpXYGdf10"

         req={
            headers:{
                authorization:`Bearer ${token}`
            }
        }
        requireAuth(req,res,next);
        expect(next).toHaveBeenCalledTimes(1);
        
    })

})