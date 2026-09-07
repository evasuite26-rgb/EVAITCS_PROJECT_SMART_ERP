import React,{useState} from "react";
import {useNavigate} from "react-router-dom";
import "../style/candidate.css";
import {
    FaUser,
    FaHome,
    FaBookOpen,
    FaCalendarAlt,
    FaFolderOpen,
    FaFileAlt,
    FaPowerOff,
    FaCalendarCheck,
    FaCode,
    FaProjectDiagram,
    FaBullseye,
    FaClock,
    FaLaptopCode,
    FaCheckCircle,
    FaArrowRight
} from "react-icons/fa";

function CandidateDashboardPage(){
    const navigate=useNavigate();
    const fullName=localStorage.getItem("fullName")||"Candidate Name";
    const [activeWeek,setActiveWeek]=useState(1);

    const logout=()=>{
        localStorage.clear();
        navigate("/");
    };

    const weeks=[
        {
            week:1,
            title:"Java Fundamentals",
            shortTitle:"Java Fundamentals",
            color:"week-blue",
            description:"Start your learning journey by building a strong foundation in Java programming and understanding the core concepts required for software development.",
            topics:[
                "Introduction to Java and Development Environment Setup",
                "Java Syntax and Program Structure",
                "Variables, Data Types and Operators",
                "Control Flow: If-Else, Loops and Switch Statements"
            ],
            outcome:"Build a strong understanding of fundamental Java programming concepts and write basic Java programs independently.",
            duration:"Week 1",
            handsOn:"Coding Exercises and Practice Assignments"
        },
        {
            week:2,
            title:"Object-Oriented Programming",
            shortTitle:"OOPs with Java",
            color:"week-orange",
            description:"Learn how to design structured and reusable applications using Object-Oriented Programming principles in Java.",
            topics:[
                "Classes and Objects",
                "Constructors and Methods",
                "Inheritance and Polymorphism",
                "Encapsulation and Abstraction"
            ],
            outcome:"Understand how to design applications using core Object-Oriented Programming principles.",
            duration:"Week 2",
            handsOn:"Object-Oriented Programming Exercises"
        },
        {
            week:3,
            title:"Advanced Java",
            shortTitle:"Advanced Java",
            color:"week-green",
            description:"Move beyond the basics and explore advanced Java concepts required for building structured and scalable applications.",
            topics:[
                "Collections Framework",
                "Exception Handling",
                "String and Utility Classes",
                "File Handling and Advanced Java Concepts"
            ],
            outcome:"Develop confidence in using advanced Java features for real-world application development.",
            duration:"Week 3",
            handsOn:"Advanced Java Coding Tasks"
        },
        {
            week:4,
            title:"JDBC and Database",
            shortTitle:"JDBC & Database",
            color:"week-purple",
            description:"Understand how Java applications communicate with databases and learn the fundamentals of database-driven application development.",
            topics:[
                "Database Fundamentals",
                "SQL and MySQL Basics",
                "JDBC Connectivity",
                "CRUD Operations"
            ],
            outcome:"Build Java applications capable of storing, retrieving and managing data using databases.",
            duration:"Week 4",
            handsOn:"Database Connectivity and CRUD Practice"
        },
        {
            week:5,
            title:"Web Technologies",
            shortTitle:"Web Technologies",
            color:"week-red",
            description:"Learn the fundamentals of web development and understand how frontend and backend systems work together.",
            topics:[
                "Web Application Fundamentals",
                "HTTP and Request-Response Flow",
                "Frontend and Backend Communication",
                "Introduction to Web Architecture"
            ],
            outcome:"Understand the core concepts behind modern web applications and client-server communication.",
            duration:"Week 5",
            handsOn:"Web Application Exercises"
        },
        {
            week:6,
            title:"Spring Framework",
            shortTitle:"Spring Framework",
            color:"week-cyan",
            description:"Explore the Spring Framework and learn how enterprise Java applications are structured using modern development practices.",
            topics:[
                "Introduction to Spring",
                "Dependency Injection",
                "Spring Core Concepts",
                "Application Layer Structure"
            ],
            outcome:"Understand how the Spring Framework simplifies enterprise Java application development.",
            duration:"Week 6",
            handsOn:"Spring Framework Practice"
        },
        {
            week:7,
            title:"Spring Boot",
            shortTitle:"Spring Boot",
            color:"week-indigo",
            description:"Learn to build modern backend applications using Spring Boot and develop structured RESTful services.",
            topics:[
                "Spring Boot Fundamentals",
                "REST API Development",
                "Controller and Service Layers",
                "Application Configuration"
            ],
            outcome:"Build backend applications and REST APIs using Spring Boot.",
            duration:"Week 7",
            handsOn:"Spring Boot Application Development"
        },
        {
            week:8,
            title:"Real World Project",
            shortTitle:"Real World Project",
            color:"week-pink",
            description:"Apply the concepts learned throughout the program by working on a practical application inspired by real development environments.",
            topics:[
                "Project Planning",
                "Application Architecture",
                "Feature Development",
                "Testing and Debugging"
            ],
            outcome:"Gain practical experience by applying technical concepts to a structured project.",
            duration:"Week 8",
            handsOn:"Hands-On Project Development"
        },
        {
            week:9,
            title:"Capstone Project",
            shortTitle:"Capstone Project",
            color:"week-teal",
            description:"Bring your learning together by working on a final project that demonstrates your understanding of the complete development journey.",
            topics:[
                "Project Implementation",
                "Integration of Core Technologies",
                "Problem Solving and Debugging",
                "Final Project Review"
            ],
            outcome:"Demonstrate practical development skills through a complete capstone project.",
            duration:"Week 9",
            handsOn:"Capstone Project Implementation"
        }
    ];

    const currentWeek=weeks.find(item=>item.week===activeWeek);

    return(
        <div className="candidate-container">
            <header className="candidate-header">
                <div className="candidate-welcome-user">
                    <div className="header-user-icon">
                        <FaUser/>
                    </div>
                    <div className="header-user-text">
                        <span>Welcome,</span>
                        <strong>{fullName}</strong>
                    </div>
                </div>
                <div className="header-program-name">
                    Enterprise AI Full Stack Java Developer Program
                </div>

                <button className="logout-btn1"onClick={logout}>
                    <FaPowerOff/>
                    <span>Logout</span>
                </button>
            </header>

            <main className="dashboard-content">

                <section className="learning-hero">
                    <div className="learning-hero-main">
                        <h1>Welcome to Your Learning Journey</h1>
                        <p>
                            Your learning journey is designed to help you build strong programming fundamentals, develop practical technical skills and progress toward enterprise-level application development through structured learning and hands-on practice.
                        </p>

                        <div className="journey-highlights">
                            <div className="journey-highlight-card">
                                <div className="journey-icon duration-icon">
                                    <FaCalendarCheck/>
                                </div>
                                <div>
                                    <strong>9</strong>
                                    <span>Weeks Duration</span>
                                </div>
                            </div>

                            <div className="journey-highlight-card">
                                <div className="journey-icon module-icon">
                                    <FaBookOpen/>
                                </div>
                                <div>
                                    <strong>9</strong>
                                    <span>Core Modules</span>
                                </div>
                            </div>

                            <div className="journey-highlight-card">
                                <div className="journey-icon project-icon">
                                    <FaProjectDiagram/>
                                </div>
                                <div>
                                    <strong>2</strong>
                                    <span>Major Projects</span>
                                </div>
                            </div>

                            <div className="journey-highlight-card">
                                <div className="journey-icon practice-icon">
                                    <FaLaptopCode/>
                                </div>
                                <div>
                                    <strong>Hands-on</strong>
                                    <span>Practical Learning</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="program-about">
                        <h3>About the Program</h3>
                        <p>
                            A structured learning journey focused on developing programming knowledge, practical development skills and experience with modern application development concepts.
                        </p>
                    </div>
                </section>

                <section className="program-overview-section">
                    <div className="overview-heading">
                        <h2>Program Overview</h2>
                        <p>A structured 9-week learning roadmap designed to build your skills step by step.</p>
                    </div>

                    <div className="program-stepper">
                        {weeks.map((item,index)=>(
                            <div
                                className={`stepper-item ${item.color} ${activeWeek===item.week?"active":""}`}
                                key={item.week}
                            >
                                <div className="stepper-line-wrapper">
                                    <button
                                        className="step-circle"
                                        onClick={()=>setActiveWeek(item.week)}
                                        aria-label={`View Week ${item.week}`}
                                    >
                                        {item.week}
                                    </button>
                                    {index<weeks.length-1&&(
                                        <div className="step-connector"></div>
                                    )}
                                </div>

                                <button
                                    className="step-label"
                                    onClick={()=>setActiveWeek(item.week)}
                                >
                                    <span>Week {item.week}</span>
                                    <strong>{item.shortTitle}</strong>
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className={`week-details-card ${currentWeek.color}`}>
                        <div className="week-details-main">
                            <div className="week-title-row">
                                <div className="week-number-badge">
                                    Week {currentWeek.week}
                                </div>
                                <h2>{currentWeek.title}</h2>
                            </div>

                            <p className="week-description">
                                {currentWeek.description}
                            </p>

                            <div className="week-topics">
                                <h3>What You Will Learn</h3>
                                <ul>
                                    {currentWeek.topics.map((topic,index)=>(
                                        <li key={index}>
                                            <FaCheckCircle/>
                                            <span>{topic}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <div className="week-info-panel">
                            <div className="week-info-item">
                                <div className="week-info-icon">
                                    <FaBullseye/>
                                </div>
                                <div>
                                    <h4>Learning Outcome</h4>
                                    <p>{currentWeek.outcome}</p>
                                </div>
                            </div>

                            <div className="week-info-item">
                                <div className="week-info-icon">
                                    <FaClock/>
                                </div>
                                <div>
                                    <h4>Duration</h4>
                                    <p>{currentWeek.duration}</p>
                                </div>
                            </div>

                            <div className="week-info-item">
                                <div className="week-info-icon">
                                    <FaCode/>
                                </div>
                                <div>
                                    <h4>Hands-on</h4>
                                    <p>{currentWeek.handsOn}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="journey-navigation">
                    <div>
                        <span className="journey-navigation-label">LEARNING ROADMAP</span>
                        <h2>Continue Your Learning Journey</h2>
                        <p>Select any week from the roadmap above to explore its learning objectives and practical activities.</p>
                    </div>

                    <button
                        className="continue-learning-btn"
                        onClick={()=>setActiveWeek(activeWeek===9?1:activeWeek+1)}
                    >
                        <span>Next Week</span>
                        <FaArrowRight/>
                    </button>
                </section>

            </main>
        </div>
    );
}

export default CandidateDashboardPage;