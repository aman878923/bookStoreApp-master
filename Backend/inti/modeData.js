import mongoose from 'mongoose';
import Book from '../model/book.model.js';

const createCoverDataUri = (title, colorA, colorB) => {
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${colorA}"/><stop offset="100%" stop-color="${colorB}"/></linearGradient></defs><rect width="400" height="600" rx="16" fill="url(#g)"/><rect x="24" y="24" width="352" height="552" rx="12" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2"/><text x="200" y="290" fill="#ffffff" font-family="Georgia,serif" font-size="26" font-weight="bold" text-anchor="middle">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const paidBooks = [
    {
      name: "To Kill a Mockingbird",
      price: 15.99,
      category: "Fiction",
      image: createCoverDataUri("To Kill a Mockingbird", "#ec4899", "#8b5cf6"),
      title: "A classic novel by Harper Lee"
    },
    {
      name: "The Great Gatsby",
      price: 12.99,
      category: "Fiction",
      image: createCoverDataUri("The Great Gatsby", "#6366f1", "#0ea5e9"),
      title: "A novel by F. Scott Fitzgerald"
    },
    {
      name: "1984",
      price: 10.99,
      category: "Dystopian",
      image: createCoverDataUri("1984", "#1e293b", "#dc2626"),
      title: "A classic dystopian novel by George Orwell"
    },
    {
      name: "The Catcher in the Rye",
      price: 9.99,
      category: "Fiction",
      image: createCoverDataUri("The Catcher in the Rye", "#f97316", "#db2777"),
      title: "A classic coming-of-age novel by J.D. Salinger"
    },
    {
      name: "The Hitchhiker's Guide to the Galaxy",
      price: 14.99,
      category: "Science Fiction",
      image: createCoverDataUri("Hitchhiker's Guide", "#0f172a", "#10b981"),
      title: "A comedic science fiction series by Douglas Adams"
    }
];

const seedPaidBooks = async () => {
    try {
        const existingPaidBooks = await Book.find({ category: { $ne: "Free" } });
        
        if (existingPaidBooks.length === 0) {
            await Book.insertMany(paidBooks);
            console.log('Paid books data successfully seeded');
        } else {
            console.log('Paid books already exist in database');
        }
    } catch (error) {
        console.error('Error seeding paid books:', error);
    }
};

export default seedPaidBooks;
