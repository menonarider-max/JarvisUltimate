"""
🎯 TASK ANALYZER MODULE
Intelligent task analysis and AI selection for optimal delegation
"""

import re
import json
from datetime import datetime
from typing import Dict, List, Any, Tuple
from dataclasses import dataclass
from enum import Enum

class TaskComplexity(Enum):
    SIMPLE = "simple"
    MEDIUM = "medium"
    COMPLEX = "complex"
    ENTERPRISE = "enterprise"

class TaskType(Enum):
    ARCHITECTURE = "architecture"
    API_DEVELOPMENT = "api_development"
    UI_DESIGN = "ui_design"
    MOBILE_DEV = "mobile_development"
    DATABASE = "database"
    INTEGRATION = "integration"
    TESTING = "testing"
    DEPLOYMENT = "deployment"
    DOCUMENTATION = "documentation"
    ANALYSIS = "analysis"
    CREATIVE = "creative"
    OPTIMIZATION = "optimization"

@dataclass
class TaskAnalysis:
    """Comprehensive task analysis result"""
    task_type: TaskType
    complexity: TaskComplexity
    optimal_ai: str
    backup_ai: str
    estimated_time: str
    confidence_score: float
    required_skills: List[str]
    dependencies: List[str]
    follow_up_tasks: List[str]
    keywords_matched: List[str]

class TaskAnalyzer:
    """
    Advanced task analysis engine for optimal AI delegation
    Uses pattern matching, keyword analysis, and complexity assessment
    """

    def __init__(self):
        self.ai_expertise_matrix = self._load_ai_expertise_matrix()
        self.task_patterns = self._load_task_patterns()
        self.complexity_indicators = self._load_complexity_indicators()
        self.skill_requirements = self._load_skill_requirements()

    def _load_ai_expertise_matrix(self) -> Dict[str, Dict]:
        """Load comprehensive AI expertise and capability matrix"""
        return {
            "claude": {
                "primary_strengths": [
                    "system_architecture", "database_design", "complex_algorithms",
                    "business_logic", "security_implementation", "data_modeling",
                    "code_review", "technical_writing", "error_handling",
                    "performance_optimization", "scalability_planning"
                ],
                "secondary_strengths": [
                    "integration_patterns", "testing_strategies", "documentation",
                    "requirement_analysis", "risk_assessment"
                ],
                "optimal_tasks": [
                    "design database schema", "create system architecture",
                    "implement security", "complex business logic",
                    "performance optimization", "code review"
                ],
                "capability_score": {
                    "architecture": 10, "database": 10, "security": 9,
                    "api": 7, "ui": 4, "mobile": 5, "creative": 6,
                    "analysis": 9, "optimization": 9, "testing": 8
                }
            },
            "openai": {
                "primary_strengths": [
                    "api_development", "rapid_prototyping", "code_generation",
                    "integration", "automation", "testing", "debugging",
                    "refactoring", "endpoint_creation", "middleware"
                ],
                "secondary_strengths": [
                    "deployment_scripts", "ci_cd", "monitoring",
                    "logging", "error_handling"
                ],
                "optimal_tasks": [
                    "create api endpoints", "implement authentication",
                    "integration testing", "deployment automation",
                    "rapid prototyping", "bug fixes"
                ],
                "capability_score": {
                    "architecture": 7, "database": 6, "security": 7,
                    "api": 10, "ui": 6, "mobile": 6, "creative": 7,
                    "analysis": 7, "optimization": 8, "testing": 9
                }
            },
            "gemini": {
                "primary_strengths": [
                    "ui_design", "data_visualization", "user_experience",
                    "dashboard_creation", "chart_generation", "mobile_ui",
                    "responsive_design", "data_analysis", "reporting"
                ],
                "secondary_strengths": [
                    "multimodal_processing", "image_analysis",
                    "content_generation", "user_research"
                ],
                "optimal_tasks": [
                    "design user interface", "create dashboard",
                    "data visualization", "mobile app ui",
                    "user experience design", "analytics reports"
                ],
                "capability_score": {
                    "architecture": 5, "database": 6, "security": 5,
                    "api": 6, "ui": 10, "mobile": 8, "creative": 9,
                    "analysis": 9, "optimization": 6, "testing": 6
                }
            },
            "grok": {
                "primary_strengths": [
                    "creative_solutions", "innovative_features", "mobile_development",
                    "voice_interfaces", "experimental_tech", "rapid_iteration",
                    "android_development", "kotlin", "swift", "unconventional_approaches"
                ],
                "secondary_strengths": [
                    "brainstorming", "feature_ideation", "prototype_creation",
                    "user_interaction_design", "emerging_tech_integration"
                ],
                "optimal_tasks": [
                    "android app development", "voice commands",
                    "creative features", "mobile innovation",
                    "experimental implementations", "rapid prototypes"
                ],
                "capability_score": {
                    "architecture": 6, "database": 5, "security": 6,
                    "api": 7, "ui": 8, "mobile": 10, "creative": 10,
                    "analysis": 6, "optimization": 7, "testing": 7
                }
            }
        }

    def _load_task_patterns(self) -> Dict[TaskType, List[str]]:
        """Load task type identification patterns"""
        return {
            TaskType.ARCHITECTURE: [
                r"system.*architect", r"design.*system", r"architect.*solution",
                r"overall.*design", r"structure.*application", r"component.*design",
                r"scalability.*plan", r"technology.*stack"
            ],
            TaskType.DATABASE: [
                r"database.*design", r"schema.*design", r"data.*model",
                r"create.*table", r"sql.*query", r"database.*optimization",
                r"data.*structure", r"orm.*implementation"
            ],
            TaskType.API_DEVELOPMENT: [
                r"api.*endpoint", r"rest.*api", r"graphql.*api",
                r"create.*endpoint", r"api.*integration", r"web.*service",
                r"microservice", r"api.*gateway"
            ],
            TaskType.UI_DESIGN: [
                r"user.*interface", r"ui.*design", r"frontend.*design",
                r"dashboard.*design", r"mobile.*ui", r"responsive.*design",
                r"user.*experience", r"wireframe", r"mockup"
            ],
            TaskType.MOBILE_DEV: [
                r"mobile.*app", r"android.*app", r"ios.*app",
                r"kotlin.*development", r"swift.*development", r"react.*native",
                r"flutter.*app", r"mobile.*interface"
            ],
            TaskType.INTEGRATION: [
                r"integrate.*system", r"third.*party.*integration", r"api.*integration",
                r"connect.*service", r"webhook.*implementation", r"sync.*data",
                r"external.*api", r"service.*integration"
            ],
            TaskType.TESTING: [
                r"unit.*test", r"integration.*test", r"test.*automation",
                r"quality.*assurance", r"test.*suite", r"testing.*framework",
                r"mock.*testing", r"end.*to.*end.*test"
            ],
            TaskType.DEPLOYMENT: [
                r"deploy.*application", r"ci.*cd.*pipeline", r"docker.*container",
                r"kubernetes.*deployment", r"production.*deployment", r"hosting.*setup",
                r"server.*configuration", r"cloud.*deployment"
            ],
            TaskType.ANALYSIS: [
                r"data.*analysis", r"performance.*analysis", r"code.*review",
                r"requirement.*analysis", r"business.*analysis", r"impact.*analysis",
                r"feasibility.*study", r"technical.*analysis"
            ],
            TaskType.CREATIVE: [
                r"innovative.*feature", r"creative.*solution", r"brainstorm.*ideas",
                r"experimental.*approach", r"novel.*implementation", r"out.*of.*box",
                r"cutting.*edge", r"breakthrough.*solution"
            ]
        }

    def _load_complexity_indicators(self) -> Dict[TaskComplexity, Dict]:
        """Load complexity assessment indicators"""
        return {
            TaskComplexity.SIMPLE: {
                "keywords": ["fix", "update", "change", "modify", "adjust", "tweak"],
                "estimated_hours": 1,
                "max_lines": 50,
                "ai_coordination": 1
            },
            TaskComplexity.MEDIUM: {
                "keywords": ["create", "build", "implement", "add", "develop", "setup"],
                "estimated_hours": 4,
                "max_lines": 300,
                "ai_coordination": 1
            },
            TaskComplexity.COMPLEX: {
                "keywords": ["design", "architect", "integrate", "optimize", "secure"],
                "estimated_hours": 16,
                "max_lines": 1000,
                "ai_coordination": 2
            },
            TaskComplexity.ENTERPRISE: {
                "keywords": ["system", "platform", "infrastructure", "scalable", "enterprise"],
                "estimated_hours": 40,
                "max_lines": 5000,
                "ai_coordination": 3
            }
        }

    def _load_skill_requirements(self) -> Dict[str, List[str]]:
        """Load skill requirements for different task types"""
        return {
            "database_skills": ["sql", "orm", "data_modeling", "query_optimization"],
            "api_skills": ["rest", "graphql", "authentication", "middleware"],
            "frontend_skills": ["html", "css", "javascript", "responsive_design"],
            "mobile_skills": ["kotlin", "swift", "react_native", "flutter"],
            "architecture_skills": ["system_design", "scalability", "security", "performance"],
            "integration_skills": ["webhooks", "api_integration", "data_sync", "messaging"]
        }

    def analyze_task(self, task_description: str, context: str = "") -> TaskAnalysis:
        """
        Comprehensive task analysis with optimal AI recommendation
        """
        # Combine task and context for analysis
        full_text = f"{task_description} {context}".lower()

        # Identify task type
        task_type = self._identify_task_type(full_text)

        # Assess complexity
        complexity = self._assess_complexity(full_text)

        # Determine optimal AI
        optimal_ai, backup_ai, confidence = self._determine_optimal_ai(full_text, task_type)

        # Extract requirements and dependencies
        required_skills = self._extract_required_skills(full_text, task_type)
        dependencies = self._identify_dependencies(full_text)
        follow_up_tasks = self._suggest_follow_up_tasks(task_type, complexity)

        # Get matched keywords
        keywords_matched = self._extract_matched_keywords(full_text)

        return TaskAnalysis(
            task_type=task_type,
            complexity=complexity,
            optimal_ai=optimal_ai,
            backup_ai=backup_ai,
            estimated_time=self._estimate_time(complexity),
            confidence_score=confidence,
            required_skills=required_skills,
            dependencies=dependencies,
            follow_up_tasks=follow_up_tasks,
            keywords_matched=keywords_matched
        )

    def _identify_task_type(self, text: str) -> TaskType:
        """Identify primary task type using pattern matching"""
        scores = {}

        for task_type, patterns in self.task_patterns.items():
            score = 0
            for pattern in patterns:
                matches = len(re.findall(pattern, text, re.IGNORECASE))
                score += matches * 2  # Weight pattern matches highly

            # Additional keyword scoring
            task_keywords = {
                TaskType.DATABASE: ["database", "table", "query", "sql", "schema"],
                TaskType.API_DEVELOPMENT: ["api", "endpoint", "service", "integration"],
                TaskType.UI_DESIGN: ["ui", "interface", "design", "frontend", "dashboard"],
                TaskType.MOBILE_DEV: ["mobile", "app", "android", "ios", "kotlin"],
                TaskType.ARCHITECTURE: ["architecture", "system", "design", "structure"]
            }

            if task_type in task_keywords:
                for keyword in task_keywords[task_type]:
                    if keyword in text:
                        score += 1

            scores[task_type] = score

        # Return highest scoring task type
        if max(scores.values()) == 0:
            return TaskType.ARCHITECTURE  # Default fallback

        return max(scores.items(), key=lambda x: x[1])[0]

    def _assess_complexity(self, text: str) -> TaskComplexity:
        """Assess task complexity based on indicators"""
        complexity_scores = {}

        for complexity, indicators in self.complexity_indicators.items():
            score = 0
            for keyword in indicators["keywords"]:
                if keyword in text:
                    score += 1

            # Additional complexity indicators
            if any(word in text for word in ["system", "architecture", "enterprise", "scalable"]):
                if complexity in [TaskComplexity.COMPLEX, TaskComplexity.ENTERPRISE]:
                    score += 2

            complexity_scores[complexity] = score

        if max(complexity_scores.values()) == 0:
            return TaskComplexity.MEDIUM  # Default

        return max(complexity_scores.items(), key=lambda x: x[1])[0]

    def _determine_optimal_ai(self, text: str, task_type: TaskType) -> Tuple[str, str, float]:
        """Determine optimal AI based on expertise and task requirements"""
        ai_scores = {}

        for ai_name, expertise in self.ai_expertise_matrix.items():
            score = 0

            # Score based on primary strengths
            for strength in expertise["primary_strengths"]:
                if strength.replace("_", " ") in text:
                    score += 3

            # Score based on secondary strengths
            for strength in expertise["secondary_strengths"]:
                if strength.replace("_", " ") in text:
                    score += 1

            # Score based on optimal tasks
            for optimal_task in expertise["optimal_tasks"]:
                if any(word in text for word in optimal_task.split()):
                    score += 2

            # Direct capability scoring
            task_capability_map = {
                TaskType.ARCHITECTURE: "architecture",
                TaskType.DATABASE: "database",
                TaskType.API_DEVELOPMENT: "api",
                TaskType.UI_DESIGN: "ui",
                TaskType.MOBILE_DEV: "mobile",
                TaskType.CREATIVE: "creative",
                TaskType.ANALYSIS: "analysis",
                TaskType.OPTIMIZATION: "optimization",
                TaskType.TESTING: "testing"
            }

            if task_type in task_capability_map:
                capability_key = task_capability_map[task_type]
                score += expertise["capability_score"].get(capability_key, 5)

            ai_scores[ai_name] = score

        # Get top 2 AIs
        sorted_ais = sorted(ai_scores.items(), key=lambda x: x[1], reverse=True)
        optimal_ai = sorted_ais[0][0]
        backup_ai = sorted_ais[1][0] if len(sorted_ais) > 1 else optimal_ai

        # Calculate confidence based on score difference
        max_score = sorted_ais[0][1]
        confidence = min(max_score / 20.0, 1.0)  # Normalize to 0-1

        return optimal_ai, backup_ai, confidence

    def _extract_required_skills(self, text: str, task_type: TaskType) -> List[str]:
        """Extract required skills based on task content"""
        required_skills = []

        skill_indicators = {
            "python": ["python", "django", "flask", "fastapi"],
            "javascript": ["javascript", "js", "node", "react", "vue"],
            "sql": ["sql", "database", "query", "postgres", "mysql"],
            "mobile": ["android", "kotlin", "swift", "react native", "flutter"],
            "ui_design": ["ui", "css", "html", "design", "responsive"],
            "api": ["rest", "graphql", "api", "endpoint", "service"]
        }

        for skill, indicators in skill_indicators.items():
            if any(indicator in text for indicator in indicators):
                required_skills.append(skill)

        return required_skills

    def _identify_dependencies(self, text: str) -> List[str]:
        """Identify task dependencies"""
        dependencies = []

        dependency_patterns = {
            "database_setup": ["database", "schema", "model"],
            "authentication": ["auth", "login", "user", "security"],
            "api_endpoints": ["api", "endpoint", "service"],
            "ui_components": ["ui", "component", "interface"],
            "testing_framework": ["test", "testing", "quality"]
        }

        for dependency, patterns in dependency_patterns.items():
            if any(pattern in text for pattern in patterns):
                dependencies.append(dependency)

        return dependencies

    def _suggest_follow_up_tasks(self, task_type: TaskType, complexity: TaskComplexity) -> List[str]:
        """Suggest logical follow-up tasks"""
        follow_up_tasks = []

        task_workflows = {
            TaskType.DATABASE: [
                "Create API endpoints for database operations",
                "Design UI for data visualization",
                "Implement data validation and security"
            ],
            TaskType.API_DEVELOPMENT: [
                "Create frontend interface to consume APIs",
                "Implement API testing suite",
                "Add API documentation"
            ],
            TaskType.UI_DESIGN: [
                "Implement UI components in code",
                "Connect UI to backend APIs",
                "Add responsive mobile design"
            ],
            TaskType.MOBILE_DEV: [
                "Integrate mobile app with backend APIs",
                "Implement push notifications",
                "Add offline functionality"
            ]
        }

        if task_type in task_workflows:
            follow_up_tasks.extend(task_workflows[task_type][:2])  # Top 2 follow-ups

        return follow_up_tasks

    def _extract_matched_keywords(self, text: str) -> List[str]:
        """Extract keywords that influenced the analysis"""
        keywords = []

        important_keywords = [
            "database", "api", "ui", "mobile", "architecture", "design",
            "create", "build", "implement", "integrate", "optimize",
            "security", "authentication", "dashboard", "voice", "android"
        ]

        for keyword in important_keywords:
            if keyword in text:
                keywords.append(keyword)

        return keywords

    def _estimate_time(self, complexity: TaskComplexity) -> str:
        """Estimate time based on complexity"""
        time_estimates = {
            TaskComplexity.SIMPLE: "30 minutes - 1 hour",
            TaskComplexity.MEDIUM: "2-4 hours",
            TaskComplexity.COMPLEX: "1-2 days",
            TaskComplexity.ENTERPRISE: "3-7 days"
        }

        return time_estimates.get(complexity, "2-4 hours")

    def get_ai_workload_balance(self) -> Dict[str, int]:
        """Get current workload balance across AIs (mock implementation)"""
        # In real implementation, this would track actual task assignments
        return {
            "claude": 3,    # Current active tasks
            "openai": 4,
            "gemini": 1,
            "grok": 2
        }

    def recommend_task_split(self, task_description: str) -> List[Dict[str, Any]]:
        """Recommend how to split complex tasks across multiple AIs"""
        analysis = self.analyze_task(task_description)

        if analysis.complexity in [TaskComplexity.COMPLEX, TaskComplexity.ENTERPRISE]:
            # Suggest task breakdown
            subtasks = []

            if "system" in task_description.lower():
                subtasks.append({
                    "ai": "claude",
                    "task": "Design system architecture and database schema",
                    "priority": "high"
                })

            if "api" in task_description.lower():
                subtasks.append({
                    "ai": "openai",
                    "task": "Implement API endpoints and integrations",
                    "priority": "high"
                })

            if "ui" in task_description.lower() or "interface" in task_description.lower():
                subtasks.append({
                    "ai": "gemini",
                    "task": "Design user interface and dashboards",
                    "priority": "medium"
                })

            if "mobile" in task_description.lower():
                subtasks.append({
                    "ai": "grok",
                    "task": "Develop mobile app features",
                    "priority": "medium"
                })

            return subtasks

        return [{"ai": analysis.optimal_ai, "task": task_description, "priority": "medium"}]