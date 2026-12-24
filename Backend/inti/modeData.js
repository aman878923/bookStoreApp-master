import Book from "../model/book.model.js";

const createCoverDataUri = (title, author, colorA, colorB) => {
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const safeAuthor = author
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${colorA}"/><stop offset="100%" stop-color="${colorB}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><rect x="22" y="22" width="356" height="456" fill="none" stroke="rgba(244,239,232,0.4)" stroke-width="1.5"/><text x="200" y="230" fill="#F4EFE8" font-family="Georgia,serif" font-size="24" font-weight="600" text-anchor="middle">${safeTitle}</text><text x="200" y="275" fill="rgba(244,239,232,0.78)" font-family="system-ui,sans-serif" font-size="14" letter-spacing="1.2" text-anchor="middle">${safeAuthor}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const catalogBooks = [
  {
    name: "To Kill a Mockingbird",
    author: "Harper Lee",
    price: 15.99,
    category: "Fiction",
    isbn: "978-0-06-112008-4",
    publisher: "Harper Perennial",
    pages: 336,
    stock: 28,
    image: createCoverDataUri("To Kill a Mockingbird", "HARPER LEE", "#8F3D27", "#522519"),
    title: "A compassionate coming-of-age classic set in the American South.",
    description:
      "Through the eyes of young Scout Finch, Harper Lee explores justice, conscience, and quiet courage in a small Alabama town.",
  },
  {
    name: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    price: 12.99,
    category: "Classics",
    isbn: "978-0-7432-7356-5",
    publisher: "Scribner",
    pages: 180,
    stock: 22,
    image: createCoverDataUri("The Great Gatsby", "F. SCOTT FITZGERALD", "#2D4A3E", "#1A2C25"),
    title: "A glittering portrait of ambition, longing, and the Jazz Age.",
    description:
      "Nick Carraway observes the enigmatic Jay Gatsby across Long Island Sound in Fitzgerald's sharp meditation on wealth and illusion.",
  },
  {
    name: "1984",
    author: "George Orwell",
    price: 10.99,
    category: "Dystopian",
    isbn: "978-0-452-28423-4",
    publisher: "Plume",
    pages: 328,
    stock: 34,
    image: createCoverDataUri("1984", "GEORGE ORWELL", "#2B2623", "#141210"),
    title: "Orwell's enduring warning about surveillance, truth, and power.",
    description:
      "In Oceania, Winston Smith dares to keep a diary and question the omnipresent Party in one of the twentieth century's defining novels.",
  },
  {
    name: "The Catcher in the Rye",
    author: "J.D. Salinger",
    price: 9.99,
    category: "Fiction",
    isbn: "978-0-316-76948-0",
    publisher: "Little, Brown",
    pages: 277,
    stock: 19,
    image: createCoverDataUri("The Catcher in the Rye", "J.D. SALINGER", "#B44A2D", "#6E2B19"),
    title: "A candid winter weekend through New York with Holden Caulfield.",
    description:
      "Restless and perceptive, sixteen-year-old Holden searches for authenticity amid the noise and disillusionment of adulthood.",
  },
  {
    name: "The Hitchhiker's Guide to the Galaxy",
    author: "Douglas Adams",
    price: 14.99,
    category: "Science Fiction",
    isbn: "978-0-345-39180-3",
    publisher: "Del Rey",
    pages: 224,
    stock: 16,
    image: createCoverDataUri("Hitchhiker's Guide", "DOUGLAS ADAMS", "#3B4236", "#1F241D"),
    title: "A witty cosmic adventure beginning seconds before Earth is cleared.",
    description:
      "With a towel in hand and an improbable electronic guide, Arthur Dent tumbles across galaxies with aliens, robots, and dry British humor.",
  },
  {
    name: "Clean Code",
    author: "Robert C. Martin",
    price: 34.99,
    category: "Programming",
    isbn: "978-0-13-235088-4",
    publisher: "Prentice Hall",
    pages: 464,
    stock: 12,
    image: createCoverDataUri("Clean Code", "ROBERT C. MARTIN", "#4E4137", "#26201B"),
    title: "A practical handbook of agile software craftsmanship.",
    description:
      "Learn how to read, critique, and refine code into readable, maintainable software through concrete principles and case studies.",
  },
];

const seedPaidBooks = async () => {
  try {
    const existingBooks = await Book.find();
    if (existingBooks.length === 0) {
      await Book.insertMany(catalogBooks);
      console.log("Catalog books seeded successfully");
    } else {
      console.log("Catalog books already exist in database");
    }
  } catch (error) {
    console.error("Error seeding catalog books:", error);
  }
};

export default seedPaidBooks;
