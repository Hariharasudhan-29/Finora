# Product Requirements Document (PRD)

## Project Title

**Finora: An AI-Powered Personal Finance Management and Decision Support System**

---

# Version

Version: 1.0

Prepared By: Team Finora

Department: Information Technology

Academic Year: 2026–2027

---

# 1. Project Overview

Finora is an AI-powered mobile application that helps users effectively manage their personal finances. The application combines Artificial Intelligence (AI), Machine Learning (ML), Large Language Models (LLMs), Retrieval-Augmented Generation (RAG), and Multi-Agent AI to provide intelligent budgeting, expense analysis, financial forecasting, and personalized financial recommendations.

Unlike traditional finance applications that primarily record expenses, Finora acts as an intelligent financial assistant that continuously analyzes user spending behavior and provides proactive financial guidance.

---

# 2. Problem Statement

Managing personal finances has become increasingly challenging due to digital payments, online banking, subscriptions, and diverse investment opportunities. Existing finance applications mainly provide expense tracking and basic reports without offering intelligent decision support or personalized recommendations. Users often struggle with budgeting, savings planning, and financial goal management. Finora addresses these challenges through AI-driven financial analysis and personalized recommendations.

---

# 3. Vision

To become an intelligent personal financial assistant that helps every individual make informed financial decisions through Artificial Intelligence.

---

# 4. Goals

* Simplify personal finance management
* Improve budgeting habits
* Increase savings
* Predict future expenses
* Provide AI-powered financial advice
* Improve financial literacy

---

# 5. Target Users

* College Students
* Working Professionals
* Families
* Freelancers
* Small Business Owners

---

# 6. Project Scope

### Included

* User Registration
* Secure Login
* Expense Tracking
* Income Management
* Budget Planning
* Savings Goals
* Financial Reports
* AI Chatbot
* Expense Prediction
* Financial Health Score
* Smart Notifications

### Excluded (Future)

* Direct Bank Integration
* Stock Trading
* Loan Processing
* Cryptocurrency Wallet

---

# 7. Functional Requirements

## User Module

* Register
* Login
* Forgot Password
* Edit Profile
* Logout

---

## Expense Module

* Add Expense
* Edit Expense
* Delete Expense
* Categorize Expense
* View History

---

## Income Module

* Add Income
* Edit Income
* Monthly Income Summary

---

## Budget Module

* Create Monthly Budget
* Budget Notifications
* Remaining Budget

---

## Goal Module

Users can create

* Vacation Goal
* Emergency Fund
* Laptop Purchase
* Vehicle Purchase

System monitors progress.

---

## Dashboard

Shows

* Income
* Expenses
* Savings
* Budget Status
* Monthly Analytics
* Financial Health Score

---

## Reports

* Daily Report
* Weekly Report
* Monthly Report
* Category-wise Report
* Yearly Report

---

## AI Assistant

Users can ask

> Can I buy a laptop?

> How can I save ₹5000 this month?

> Why are my expenses increasing?

AI provides personalized answers.

---

# 8. Non-Functional Requirements

### Performance

* Response Time < 2 sec

### Security

* JWT Authentication
* Password Hashing
* HTTPS
* AES Encryption

### Availability

99% uptime

### Scalability

Support thousands of users

---

# 9. System Architecture

```text
User
      │
      ▼
React Native Mobile App
      │
      ▼
FastAPI Backend
      │
 ┌──────────────┐
 │ PostgreSQL   │
 └──────────────┘
      │
      ▼
AI Engine
 ├── Machine Learning
 ├── LLM
 ├── RAG
 └── Multi-Agent AI
      │
      ▼
Financial Analysis Engine
      │
      ▼
Dashboard & Recommendations
```

---

# 10. Technology Stack

Frontend

* React Native
* Expo
* TypeScript

Backend

* Python
* FastAPI

Database

* PostgreSQL
* Firebase

AI

* OpenAI GPT
* LangChain
* ChromaDB
* Scikit-Learn

Tools

* GitHub
* Docker
* VS Code
* Postman

---

# 11. AI Modules

## Expense Categorization

Algorithm

Random Forest

---

## Expense Prediction

Algorithm

LightGBM

---

## AI Assistant

LLM

GPT-4 / Llama

---

## Knowledge Retrieval

RAG

LangChain + ChromaDB

---

## Financial Health

Rule-Based Engine

---

# 12. Multi-Agent AI

### Expense Agent

Analyzes expenses.

### Budget Agent

Monitors budget.

### Savings Agent

Suggests savings.

### Goal Agent

Tracks goals.

### Financial Advisor Agent

Provides recommendations.

---

# 13. Security

* JWT Authentication
* bcrypt Password Hashing
* HTTPS
* AES Encryption
* Role-Based Access Control
* Secure API Access

---

# 14. Database Tables

Users

* UserID
* Name
* Email
* Password

Transactions

* TransactionID
* UserID
* Category
* Amount
* Date

Budget

* BudgetID
* UserID
* Category
* Limit

Goals

* GoalID
* TargetAmount
* SavedAmount

Recommendations

* RecommendationID
* Message
* Date

---

# 15. Algorithms

| Module                 | Algorithm     |
| ---------------------- | ------------- |
| Expense Categorization | Random Forest |
| Expense Prediction     | LightGBM      |
| AI Chatbot             | GPT-4         |
| Knowledge Retrieval    | RAG           |
| Multi-Agent AI         | LangGraph     |
| Financial Health       | Rule-Based    |

---

# 16. User Flow

```text
Login
↓

Dashboard

↓

Add Income

↓

Add Expense

↓

AI Analysis

↓

Financial Health

↓

Budget Analysis

↓

Recommendations

↓

Reports
```

---

# 17. Future Enhancements

* Bank API Integration
* OCR Receipt Scanner
* Voice Assistant
* Investment Portfolio
* Tax Calculator
* Loan EMI Planner
* AI Financial Simulator
* Family Expense Sharing
* Cross-Platform Web Dashboard

---

# 18. Expected Outcome

Finora will provide users with an intelligent and personalized financial management platform capable of tracking expenses, forecasting financial trends, improving budgeting habits, and delivering AI-powered recommendations for better financial decision-making.

---

# 19. Success Metrics

* Budget accuracy
* Expense prediction accuracy
* User engagement
* Savings improvement
* Financial Health Score improvement
* User satisfaction

---

# 20. References

1. Q. Bi et al., *Software Architecture for Machine Learning in Personal Financial Planning*, IEEE IETC, 2020.
2. S. Vaduka et al., *Optimizing Personal Finance Management through AI-Driven Decision Support Systems*, IEEE TENSYMP, 2024.
3. AI-Powered Financial Consultant for Secure and Intelligent Personal Finance Management, IEEE ICoECIT, 2026.
4. A. Sharma et al., *Optimizing Personal Finances Using Bayesian Hyperparameter-Tuned LightGBM*, IEEE ICCIST, 2025.
5. N. Cao, *A Financial Decision Support Optimization System Based on Artificial Intelligence and Data Mining Algorithms*, IEEE EEBDA, 2024.
