import Invoice from "../models/Invoice.js";
import Subscription from "../models/Subscription.js";

export const generateInvoice = async (req, res, next) => {
  try {
    const { vendorId } = req.body;
    const subscription = await Subscription.findOne({ vendor: vendorId });

    const amount = subscription ? subscription.monthlyFee : 299;

    const invoice = await Invoice.create({
      vendor: vendorId,
      amount,
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
    });

    res.status(201).json(invoice);
  } catch (error) {
    next(error);
  }
};

export const getInvoices = async (req, res, next) => {
  try {
    const query = req.user.role === "vendor" ? { vendor: req.user._id } : {};
    const invoices = await Invoice.find(query).populate("vendor", "name email").sort({ createdAt: -1 });

    res.json(invoices);
  } catch (error) {
    next(error);
  }
};

export const updateInvoiceAmount = async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      const error = new Error("Amount must be a valid non-negative number");
      error.status = 400;
      throw error;
    }

    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { amount },
      { new: true, runValidators: true }
    ).populate("vendor", "name email");

    if (!invoice) {
      const error = new Error("Invoice not found");
      error.status = 404;
      throw error;
    }

    res.json(invoice);
  } catch (error) {
    next(error);
  }
};
