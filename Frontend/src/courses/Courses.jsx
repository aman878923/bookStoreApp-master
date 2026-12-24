import React from "react";
import Course from "../components/Course";
import Footer from "../components/Footer";

function Courses() {
  return (
    <div className="min-h-screen bg-paper dark:bg-espresso">
      <Course />
      <Footer />
    </div>
  );
}

export default Courses;
