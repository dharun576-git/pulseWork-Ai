import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const User = {
  find: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
};

jest.unstable_mockModule("../../models/User.js", () => ({ default: User }));

const { default: usersRouter } = await import("../../routes/users.js");

const app = express();
app.use(express.json());
app.use("/", usersRouter);

const withSelect = (result) => ({
  select: jest.fn().mockResolvedValue(result),
});

describe("users routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /", () => {
    test("returns users without selecting passwords", async () => {
      const users = [{ _id: "user-1", username: "Ari" }];
      const select = jest.fn().mockResolvedValue(users);
      User.find.mockReturnValue({ select });

      const response = await request(app).get("/");

      expect(response.status).toBe(200);
      expect(response.body).toEqual(users);
      expect(User.find).toHaveBeenCalledTimes(1);
      expect(select).toHaveBeenCalledWith("-password");
    });

    test("returns 500 when the database query fails", async () => {
      User.find.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error("Database unavailable")),
      });

      const response = await request(app).get("/");

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: "Database unavailable" });
    });
  });

  describe("GET /:id", () => {
    test("returns a user without selecting its password", async () => {
      const user = { _id: "user-1", username: "Ari" };
      const select = jest.fn().mockResolvedValue(user);
      User.findById.mockReturnValue({ select });

      const response = await request(app).get("/user-1");

      expect(response.status).toBe(200);
      expect(response.body).toEqual(user);
      expect(User.findById).toHaveBeenCalledWith("user-1");
      expect(select).toHaveBeenCalledWith("-password");
    });

    test("returns 404 when the user does not exist", async () => {
      User.findById.mockReturnValue(withSelect(null));

      const response = await request(app).get("/missing");

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: "User not found" });
    });

    test("returns 400 when the lookup fails", async () => {
      User.findById.mockReturnValue({
        select: jest.fn().mockRejectedValue(new Error("Invalid ID")),
      });

      const response = await request(app).get("/invalid");

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Invalid user ID",
        error: "Invalid ID",
      });
    });
  });

  describe("POST /", () => {
    test("rejects requests missing required fields", async () => {
      const response = await request(app).post("/").send({ username: "Ari" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Username, email, and phone number are required",
      });
      expect(User.create).not.toHaveBeenCalled();
    });

    test("creates a user", async () => {
      const payload = {
        username: "Ari",
        email: "ari@example.com",
        phonenumber: "555-0100",
      };
      const user = { _id: "user-1", ...payload };
      User.create.mockResolvedValue(user);

      const response = await request(app).post("/").send(payload);

      expect(response.status).toBe(201);
      expect(response.body).toEqual(user);
      expect(User.create).toHaveBeenCalledWith(payload);
    });

    test("returns 409 when the email already exists", async () => {
      User.create.mockRejectedValue({ code: 11000 });

      const response = await request(app).post("/").send({
        username: "Ari",
        email: "ari@example.com",
        phonenumber: "555-0100",
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ message: "Email already exists" });
    });
  });

  describe("PUT /:id", () => {
    test("updates a user", async () => {
      const payload = {
        username: "Ari",
        email: "ari@example.com",
        phonenumber: "555-0100",
      };
      const user = { _id: "user-1", ...payload };
      const select = jest.fn().mockResolvedValue(user);
      User.findByIdAndUpdate.mockReturnValue({ select });

      const response = await request(app).put("/user-1").send(payload);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        message: "User updated successfully",
        Updateduser: user,
      });
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        "user-1",
        { $set: payload },
        { new: true, runValidators: true },
      );
      expect(select).toHaveBeenCalledWith("-password");
    });

    test("returns 404 when the user does not exist", async () => {
      User.findByIdAndUpdate.mockReturnValue(withSelect(null));

      const response = await request(app).put("/missing").send({});

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: "User not found" });
    });

    test("returns 409 when the updated email already exists", async () => {
      User.findByIdAndUpdate.mockReturnValue({
        select: jest.fn().mockRejectedValue({ code: 11000 }),
      });

      const response = await request(app).put("/user-1").send({
        email: "taken@example.com",
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ message: "Email already exists" });
    });
  });

  describe("DELETE /:id", () => {
    test("deletes a user", async () => {
      const user = { _id: "user-1", username: "Ari" };
      User.findByIdAndDelete.mockResolvedValue(user);

      const response = await request(app).delete("/user-1");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        message: "User deleted successfully",
        users: user,
      });
      expect(User.findByIdAndDelete).toHaveBeenCalledWith("user-1");
    });

    test("returns 404 when the user does not exist", async () => {
      User.findByIdAndDelete.mockResolvedValue(null);

      const response = await request(app).delete("/missing");

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: "User not found" });
    });

    test("returns 400 when deletion fails", async () => {
      User.findByIdAndDelete.mockRejectedValue(new Error("Invalid ID"));

      const response = await request(app).delete("/invalid");

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Invalid ID" });
    });
  });
});