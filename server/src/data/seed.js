import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Complaint from "../models/Complaint.js";
import TechnicianAssignment from "../models/TechnicianAssignment.js";
import InventoryItem from "../models/InventoryItem.js";
import Subscription from "../models/Subscription.js";
import Invoice from "../models/Invoice.js";
import Feedback from "../models/Feedback.js";

dotenv.config();

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany(),
      Complaint.deleteMany(),
      TechnicianAssignment.deleteMany(),
      InventoryItem.deleteMany(),
      Subscription.deleteMany(),
      Invoice.deleteMany(),
      Feedback.deleteMany()
    ]);

    const password = await bcrypt.hash("Password123!", 10);

    const [GBU Admin, vendor, tech, user] = await User.create([
      { name: "GBU Admin", email: "GBU Admin@gbu.ac.in", password, role: "GBU Admin" },
      { name: "GBU Vendor", email: "vendor@gbu.ac.in", password, role: "vendor" },
      {
        name: "GBU Tech",
        email: "tech@gbu.ac.in",
        password,
        role: "technician",
        vendorId: null,
        rating: 4.6
      },
      { name: "GBU Student", email: "user@gbu.ac.in", password, role: "user" }
    ]);

    tech.vendorId = vendor._id;
    await tech.save();

    const complaint = await Complaint.create({
      title: "AC not cooling",
      description: "Lecture hall AC failed during class hours",
      category: "electrical",
      priority: "high",
      createdBy: user._id,
      assignedTechnician: tech._id,
      vendor: vendor._id,
      status: "assigned",
      location: { building: "Science Block", room: "203" }
    });

    await TechnicianAssignment.create({
      complaint: complaint._id,
      technician: tech._id,
      assignedBy: GBU Admin._id,
      status: "in_progress"
    });

    await InventoryItem.create([
      { name: "AC Capacitor", quantity: 7, minStock: 10, unitPrice: 30, vendor: vendor._id },
      { name: "LED Panel", quantity: 20, minStock: 8, unitPrice: 12, vendor: vendor._id }
    ]);

    await Subscription.create({
      vendor: vendor._id,
      plan: "growth",
      monthlyFee: 499,
      renewalDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30)
    });

    await Invoice.create({
      vendor: vendor._id,
      amount: 499,
      status: "pending",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
    });

    await Feedback.create({
      complaint: complaint._id,
      user: user._id,
      technician: tech._id,
      rating: 5,
      comment: "Resolved quickly and professionally"
    });

    console.log("Seed data inserted successfully");
    await mongoose.connection.close();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seed();
