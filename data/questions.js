export const questionBank = {
  Java: [
    {
      question:
        "What happens if a HashSet contains objects whose equals says they are equal but hashCode returns different values?",
      options: [
        "The objects are sorted by equals",
        "The set may contain duplicates or fail lookups unexpectedly",
        "The set automatically fixes hashCode",
        "The compiler rejects the class",
      ],
      correctAnswer: "The set may contain duplicates or fail lookups unexpectedly",
    },
    {
      question: "Which keyword is used to inherit a class in Java?",
      options: ["implements", "extends", "inherits", "super"],
      correctAnswer: "extends",
    },
    {
      question: "What is the default value of a boolean variable in a Java class?",
      options: ["true", "false", "0", "null"],
      correctAnswer: "false",
    },
    {
      question: "Which collection class does not allow duplicate elements?",
      options: ["ArrayList", "LinkedList", "HashSet", "Vector"],
      correctAnswer: "HashSet",
    },
    {
      question: "Which method is the entry point of a standalone Java application?",
      options: ["start()", "run()", "main()", "init()"],
      correctAnswer: "main()",
    },
    {
      question: "Which exception is thrown when dividing an integer by zero in Java?",
      options: [
        "NullPointerException",
        "ArithmeticException",
        "IOException",
        "NumberFormatException",
      ],
      correctAnswer: "ArithmeticException",
    },
    {
      question: "Which keyword prevents a method from being overridden?",
      options: ["static", "abstract", "final", "private"],
      correctAnswer: "final",
    },
    {
      question: "What is the size of an int data type in Java?",
      options: ["2 bytes", "4 bytes", "8 bytes", "Depends on OS"],
      correctAnswer: "4 bytes",
    },
    {
      question: "Which package contains the Scanner class?",
      options: ["java.io", "java.lang", "java.util", "java.net"],
      correctAnswer: "java.util",
    },
    {
      question: "Which OOP concept allows using the same method name with different parameters?",
      options: [
        "Method Overriding",
        "Method Overloading",
        "Encapsulation",
        "Abstraction",
      ],
      correctAnswer: "Method Overloading",
    },
  ],
  Python: [
    {
      question: "Which keyword is used to define a function in Python?",
      options: ["func", "define", "def", "function"],
      correctAnswer: "def",
    },
    {
      question: "Which data type is immutable in Python?",
      options: ["List", "Dictionary", "Set", "Tuple"],
      correctAnswer: "Tuple",
    },
    {
      question: "What is the output of print(type([])) in Python?",
      options: ["<class 'tuple'>", "<class 'list'>", "<class 'dict'>", "<class 'set'>"],
      correctAnswer: "<class 'list'>",
    },
    {
      question: "Which operator is used for floor division in Python?",
      options: ["/", "//", "%", "**"],
      correctAnswer: "//",
    },
    {
      question: "How do you start a comment in Python?",
      options: ["//", "/*", "#", "<!--"],
      correctAnswer: "#",
    },
    {
      question: "Which built-in function returns the length of a list?",
      options: ["size()", "count()", "len()", "length()"],
      correctAnswer: "len()",
    },
    {
      question: "Which method adds an element to the end of a list?",
      options: ["add()", "append()", "push()", "insert()"],
      correctAnswer: "append()",
    },
    {
      question: "What is the file extension for Python files?",
      options: [".pt", ".pyt", ".py", ".python"],
      correctAnswer: ".py",
    },
    {
      question: "Which keyword is used for exception handling in Python?",
      options: ["catch", "try", "error", "throw"],
      correctAnswer: "try",
    },
    {
      question: "Which function converts a string to an integer in Python?",
      options: ["str()", "float()", "int()", "char()"],
      correctAnswer: "int()",
    },
  ],
  DBMS: [
    {
      question: "What does DBMS stand for?",
      options: [
        "Data Backup Management System",
        "Database Management System",
        "Digital Base Management Software",
        "Data Business Model System",
      ],
      correctAnswer: "Database Management System",
    },
    {
      question: "Which SQL command is used to retrieve data from a database?",
      options: ["GET", "SELECT", "FETCH", "OPEN"],
      correctAnswer: "SELECT",
    },
    {
      question: "Which key uniquely identifies each record in a table?",
      options: ["Foreign Key", "Primary Key", "Candidate Key", "Alternate Key"],
      correctAnswer: "Primary Key",
    },
    {
      question: "Which normal form removes partial functional dependency?",
      options: ["1NF", "2NF", "3NF", "BCNF"],
      correctAnswer: "2NF",
    },
    {
      question: "Which SQL clause is used to filter rows?",
      options: ["ORDER BY", "GROUP BY", "WHERE", "HAVING"],
      correctAnswer: "WHERE",
    },
    {
      question: "What does ACID stand for in transactions?",
      options: [
        "Atomicity, Consistency, Isolation, Durability",
        "Accuracy, Consistency, Integrity, Data",
        "Atomicity, Control, Isolation, Dependency",
        "Access, Consistency, Index, Durability",
      ],
      correctAnswer: "Atomicity, Consistency, Isolation, Durability",
    },
    {
      question: "Which command removes a table completely from the database?",
      options: ["DELETE", "REMOVE", "DROP", "TRUNCATE"],
      correctAnswer: "DROP",
    },
    {
      question: "Which join returns all records when there is a match in either table?",
      options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL OUTER JOIN"],
      correctAnswer: "FULL OUTER JOIN",
    },
    {
      question: "Which language is used to define the database schema?",
      options: ["DML", "DDL", "DCL", "TCL"],
      correctAnswer: "DDL",
    },
    {
      question: "What is a Foreign Key used for?",
      options: [
        "To sort a table",
        "To link two tables together",
        "To encrypt data",
        "To remove duplicates",
      ],
      correctAnswer: "To link two tables together",
    },
  ],
  HTML: [
    {
      question: "What does HTML stand for?",
      options: [
        "Hyper Text Markup Language",
        "High Text Machine Language",
        "Hyperlinks Text Marking Language",
        "Home Tool Markup Language",
      ],
      correctAnswer: "Hyper Text Markup Language",
    },
    {
      question: "Which HTML tag is used to link an external CSS file?",
      options: ["<style>", "<script>", "<link>", "<css>"],
      correctAnswer: "<link>",
    },
    {
      question: "Which tag is used for the largest heading in HTML?",
      options: ["<h6>", "<heading>", "<h1>", "<head>"],
      correctAnswer: "<h1>",
    },
    {
      question: "Which CSS property controls the text size?",
      options: ["font-style", "text-size", "font-size", "text-style"],
      correctAnswer: "font-size",
    },
    {
      question: "Which attribute specifies an alternate text for an image?",
      options: ["title", "src", "alt", "longdesc"],
      correctAnswer: "alt",
    },
    {
      question: "Which JavaScript method selects an element by its ID?",
      options: [
        "document.querySelectorAll()",
        "document.getElementById()",
        "document.getElementsByClass()",
        "window.getId()",
      ],
      correctAnswer: "document.getElementById()",
    },
    {
      question: "Which HTML element is used to create an unordered list?",
      options: ["<ol>", "<ul>", "<li>", "<list>"],
      correctAnswer: "<ul>",
    },
    {
      question: "Which CSS property is used to make a website responsive?",
      options: ["@media", "@responsive", "@screen", "@layout"],
      correctAnswer: "@media",
    },
    {
      question: "Which storage keeps data even after the browser tab is closed?",
      options: ["sessionStorage", "localStorage", "tempStorage", "cacheOnly"],
      correctAnswer: "localStorage",
    },
    {
      question: "Which HTML tag is used to create a clickable button?",
      options: ["<btn>", "<click>", "<button>", "<input-btn>"],
      correctAnswer: "<button>",
    },
  ],
  Biology: [
    { question: "Which organelle is the main site of cellular respiration?", options: ["Ribosome", "Mitochondrion", "Golgi apparatus", "Lysosome"], correctAnswer: "Mitochondrion" },
    { question: "Which blood cells carry oxygen around the body?", options: ["Platelets", "Red blood cells", "White blood cells", "Plasma cells"], correctAnswer: "Red blood cells" },
    { question: "What is the basic structural unit of the nervous system?", options: ["Neuron", "Alveolus", "Nephron", "Osteon"], correctAnswer: "Neuron" },
    { question: "Which organ filters waste from the blood to produce urine?", options: ["Liver", "Kidney", "Pancreas", "Spleen"], correctAnswer: "Kidney" },
    { question: "Which molecule carries hereditary information in most organisms?", options: ["ATP", "DNA", "Glucose", "Hemoglobin"], correctAnswer: "DNA" },
    { question: "Where does gas exchange take place in the lungs?", options: ["Bronchi", "Alveoli", "Trachea", "Diaphragm"], correctAnswer: "Alveoli" },
    { question: "Which part of a plant absorbs most water from soil?", options: ["Flower", "Root hairs", "Stem", "Leaves"], correctAnswer: "Root hairs" },
    { question: "What is the normal role of white blood cells?", options: ["Carry oxygen", "Fight infection", "Clot blood", "Digest fats"], correctAnswer: "Fight infection" },
    { question: "Which chamber of the heart pumps oxygenated blood to the body?", options: ["Right atrium", "Right ventricle", "Left atrium", "Left ventricle"], correctAnswer: "Left ventricle" },
    { question: "Which nutrient is the body's primary quick energy source?", options: ["Carbohydrate", "Vitamin D", "Water", "Mineral"], correctAnswer: "Carbohydrate" },
  ],
  Law: [
    { question: "Which part of the Indian Constitution contains Fundamental Rights?", options: ["Part I", "Part II", "Part III", "Part IV"], correctAnswer: "Part III" },
    { question: "Who is the constitutional head of the Union of India?", options: ["Prime Minister", "President", "Chief Justice", "Speaker"], correctAnswer: "President" },
    { question: "Which writ protects a person from unlawful detention?", options: ["Mandamus", "Habeas corpus", "Certiorari", "Quo warranto"], correctAnswer: "Habeas corpus" },
    { question: "What is the minimum age to become a member of the Lok Sabha?", options: ["21", "25", "30", "35"], correctAnswer: "25" },
    { question: "Which body interprets the Constitution of India?", options: ["Election Commission", "Supreme Court", "Finance Commission", "NITI Aayog"], correctAnswer: "Supreme Court" },
    { question: "A person accused of a crime is presumed innocent until what?", options: ["Arrested", "Charged", "Proven guilty", "Questioned"], correctAnswer: "Proven guilty" },
    { question: "Which branch of government makes laws?", options: ["Legislature", "Executive", "Judiciary", "Civil service"], correctAnswer: "Legislature" },
    { question: "What does PIL stand for in Indian legal practice?", options: ["Public Interest Litigation", "Private Indian Law", "Personal Investigation Letter", "Public Inquiry List"], correctAnswer: "Public Interest Litigation" },
    { question: "Which document sets out the fundamental rules of a state?", options: ["Constitution", "Budget", "Manifesto", "Ordinance"], correctAnswer: "Constitution" },
    { question: "Which court is the highest in India?", options: ["District Court", "High Court", "Supreme Court", "Sessions Court"], correctAnswer: "Supreme Court" },
  ],
  Agriculture: [
    { question: "Which soil particle is the largest?", options: ["Clay", "Silt", "Sand", "Humus"], correctAnswer: "Sand" },
    { question: "Which nutrient is most associated with leafy vegetative growth?", options: ["Nitrogen", "Potassium", "Calcium", "Sulphur"], correctAnswer: "Nitrogen" },
    { question: "What does crop rotation help manage?", options: ["Soil fertility and pests", "Sunlight hours", "Seed color", "Farm boundaries"], correctAnswer: "Soil fertility and pests" },
    { question: "Which irrigation method delivers water directly near plant roots?", options: ["Flood irrigation", "Drip irrigation", "Furrow only", "Canal overflow"], correctAnswer: "Drip irrigation" },
    { question: "What is compost mainly made from?", options: ["Decomposed organic matter", "Crushed glass", "Pure sand", "Metal waste"], correctAnswer: "Decomposed organic matter" },
    { question: "Which instrument is commonly used to measure soil pH?", options: ["Barometer", "pH meter", "Anemometer", "Hygrometer"], correctAnswer: "pH meter" },
    { question: "Which plant tissue transports water from roots upward?", options: ["Phloem", "Xylem", "Epidermis", "Cambium"], correctAnswer: "Xylem" },
    { question: "Which practice reduces soil erosion on sloping land?", options: ["Contour farming", "Deep flooding", "Burning stubble", "Removing hedges"], correctAnswer: "Contour farming" },
    { question: "What is the main purpose of seed germination?", options: ["Begin plant growth", "Store harvested grain", "Pollinate flowers", "Dry the soil"], correctAnswer: "Begin plant growth" },
    { question: "Which macronutrient supports root development and flowering?", options: ["Phosphorus", "Sodium", "Chlorine", "Aluminium"], correctAnswer: "Phosphorus" },
  ],
  Engineering: [
    { question: "What is the SI unit of force?", options: ["Joule", "Newton", "Watt", "Pascal"], correctAnswer: "Newton" },
    { question: "Which law states that stress is proportional to strain within the elastic limit?", options: ["Newton's law", "Hooke's law", "Boyle's law", "Faraday's law"], correctAnswer: "Hooke's law" },
    { question: "Which instrument measures electric current?", options: ["Voltmeter", "Ammeter", "Ohmmeter", "Wattmeter"], correctAnswer: "Ammeter" },
    { question: "What is the SI unit of power?", options: ["Watt", "Volt", "Ampere", "Ohm"], correctAnswer: "Watt" },
    { question: "Which simple machine is a fixed pulley?", options: ["A device that changes force direction", "A device that creates energy", "A type of spring", "A hydraulic pump"], correctAnswer: "A device that changes force direction" },
    { question: "What does a thermocouple measure?", options: ["Temperature", "Pressure", "Mass", "Length"], correctAnswer: "Temperature" },
    { question: "Which material is commonly used as an electrical conductor?", options: ["Copper", "Rubber", "Glass", "Dry wood"], correctAnswer: "Copper" },
    { question: "What is the efficiency of a machine?", options: ["Output work divided by input work", "Input work plus output work", "Mass times acceleration", "Force divided by area"], correctAnswer: "Output work divided by input work" },
    { question: "Which device converts mechanical energy into electrical energy?", options: ["Generator", "Motor", "Transformer", "Rectifier"], correctAnswer: "Generator" },
    { question: "What is the SI unit of pressure?", options: ["Pascal", "Newton", "Joule", "Tesla"], correctAnswer: "Pascal" },
  ],
};

