const { z } = require("zod");

const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
const lettersSpacesRegex = /^[A-Za-z ]+$/;
const fiveDigitRegex = /^\d{5}$/;
const fourDigitRegex = /^\d{4}$/;

const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(60),
  lastName: z.string().trim().max(60).optional().default(""),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z
    .string()
    .regex(
      passwordRegex,
      "Password must be 8+ chars, include uppercase, number, and special character."
    ),
  mobile: z.string().trim().regex(/^\d{10}$/, "Enter exactly 10 digits for contact number."),
  gender: z.enum(["", "Male", "Female", "Others"]).optional().default(""),
});

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(1, "Password is required."),
  role: z.enum(["admin", "member"], {
    errorMap: () => ({ message: "Please select a valid role (admin or member)." }),
  }),
});

const bookCreateSchema = z.object({
  id: z.string().trim().regex(fiveDigitRegex, "Book ID must contain exactly 5 digits."),
  name: z
    .string()
    .trim()
    .min(1, "Book name is required.")
    .max(120)
    .regex(lettersSpacesRegex, "Book name can contain letters and spaces only."),
  author: z
    .string()
    .trim()
    .min(1, "Author is required.")
    .max(120)
    .regex(lettersSpacesRegex, "Author name can contain letters and spaces only."),
  Category: z.string().trim().min(1, "Category is required.").max(80),
  year: z.string().trim().regex(fourDigitRegex, "Published year must be 4 digits."),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be between 1 and 999.")
    .max(999, "Quantity must be between 1 and 999."),
  url: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      "Book details URL must start with http:// or https://."
    ),
});

const bookUpdateSchema = bookCreateSchema.omit({ id: true });

const memberCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(15, "Name must not exceed 15 characters.")
    .regex(lettersSpacesRegex, "Name can contain letters and spaces only."),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  phone: z.string().trim().regex(/^\d{1,10}$/, "Phone must contain 1 to 10 digits."),
  personType: z.enum(["student", "staff"]).default("student"),
});

const issueCreateSchema = z.object({
  bookId: z.string().trim().regex(fiveDigitRegex, "Book ID must contain exactly 5 digits."),
  memberId: z.string().trim().min(1, "Borrower ID is required.").max(20),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1.").max(999),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Issued date must be YYYY-MM-DD."),
});

const issueUpdateSchema = issueCreateSchema;

const returnCreateSchema = z.object({
  issueId: z.string().trim().min(1, "Active issue ID is required."),
});

const bulkIdsSchema = z.object({
  ids: z.array(z.string().trim().min(1)).min(1, "Select at least one record."),
});

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(80),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  subject: z.string().trim().min(2, "Subject is required.").max(140),
  message: z.string().trim().min(5, "Message must be at least 5 characters.").max(2000),
});

module.exports = {
  registerSchema,
  loginSchema,
  bookCreateSchema,
  bookUpdateSchema,
  memberCreateSchema,
  issueCreateSchema,
  issueUpdateSchema,
  returnCreateSchema,
  bulkIdsSchema,
  contactSchema,
};
