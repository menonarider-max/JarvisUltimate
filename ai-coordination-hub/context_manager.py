"""
📋 CONTEXT MANAGER MODULE
Maintains shared project context across all AI interactions
"""

import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from pathlib import Path
import pickle
from dataclasses import dataclass, asdict

@dataclass
class ProjectContext:
    """Core project context structure"""
    project_name: str = "JARVIS"
    business_type: str = "Produce Distribution ERP"
    current_phase: str = "Foundation Development"
    completion_percentage: float = 0.0
    active_features: List[str] = None
    completed_features: List[str] = None
    pending_features: List[str] = None
    technical_stack: Dict[str, str] = None
    integration_points: List[str] = None
    last_updated: datetime = None

    def __post_init__(self):
        if self.active_features is None:
            self.active_features = []
        if self.completed_features is None:
            self.completed_features = []
        if self.pending_features is None:
            self.pending_features = []
        if self.technical_stack is None:
            self.technical_stack = {}
        if self.integration_points is None:
            self.integration_points = []
        if self.last_updated is None:
            self.last_updated = datetime.now()

@dataclass
class AIWorkSession:
    """Individual AI work session tracking"""
    ai_name: str
    task_description: str
    start_time: datetime
    end_time: Optional[datetime] = None
    files_modified: List[str] = None
    output_summary: str = ""
    follow_up_tasks: List[str] = None
    integration_notes: str = ""

    def __post_init__(self):
        if self.files_modified is None:
            self.files_modified = []
        if self.follow_up_tasks is None:
            self.follow_up_tasks = []

class ProjectContextManager:
    """
    Manages comprehensive project context for AI coordination
    Ensures all AIs have access to current project state
    """

    def __init__(self, project_root: str = "/home/morales/JARVIS-PROJECT"):
        self.project_root = Path(project_root)
        self.context_file = self.project_root / "ai-coordination-hub" / "project_context.json"
        self.sessions_file = self.project_root / "ai-coordination-hub" / "ai_sessions.json"

        # Ensure directory exists
        self.context_file.parent.mkdir(parents=True, exist_ok=True)

        self.context = self._load_context()
        self.ai_sessions = self._load_ai_sessions()

        # Initialize default context if empty
        if not self.context:
            self._initialize_default_context()

    def _initialize_default_context(self):
        """Initialize with JARVIS project defaults"""
        self.context = ProjectContext(
            project_name="JARVIS",
            business_type="AI-Powered Produce Distribution ERP",
            current_phase="Foundation Development",
            completion_percentage=25.0,
            active_features=[
                "AI Coordination Hub",
                "Multi-AI Task Delegation",
                "Voice Command Interface Development"
            ],
            completed_features=[
                "Project Structure Setup",
                "AI Provider Integration Framework",
                "Task Analysis Engine"
            ],
            pending_features=[
                "Database Schema Implementation",
                "Inventory Management System",
                "Voice Recognition Integration",
                "Mobile App Development",
                "Invoice Generation System",
                "Customer Management Portal",
                "Square POS Integration",
                "Automated Accounting System"
            ],
            technical_stack={
                "backend": "Python, FastAPI, PostgreSQL",
                "frontend": "Streamlit, React (planned)",
                "ai_stack": "Claude, OpenAI, Gemini, Grok",
                "mobile": "Android (Kotlin), Voice API",
                "infrastructure": "Local Server, Docker",
                "integrations": "Square POS, Zoho Books (replacement)"
            },
            integration_points=[
                "AI Provider APIs (Claude, OpenAI, Gemini, Grok)",
                "Square POS API for payment processing",
                "Voice recognition (Whisper/similar)",
                "Mobile app backend APIs",
                "Database layer for all services",
                "GitHub for version control and AI collaboration"
            ]
        )
        self._save_context()

    def _load_context(self) -> Optional[ProjectContext]:
        """Load project context from file"""
        try:
            if self.context_file.exists():
                with open(self.context_file, 'r') as f:
                    data = json.load(f)
                    # Convert datetime strings back to objects
                    if 'last_updated' in data and data['last_updated']:
                        data['last_updated'] = datetime.fromisoformat(data['last_updated'])
                    return ProjectContext(**data)
        except Exception as e:
            print(f"⚠️ Error loading context: {e}")
        return None

    def _save_context(self):
        """Save project context to file"""
        try:
            # Convert datetime to string for JSON serialization
            context_dict = asdict(self.context)
            if context_dict['last_updated']:
                context_dict['last_updated'] = self.context.last_updated.isoformat()

            with open(self.context_file, 'w') as f:
                json.dump(context_dict, f, indent=2)
        except Exception as e:
            print(f"⚠️ Error saving context: {e}")

    def _load_ai_sessions(self) -> List[AIWorkSession]:
        """Load AI work sessions history"""
        try:
            if self.sessions_file.exists():
                with open(self.sessions_file, 'r') as f:
                    sessions_data = json.load(f)
                    sessions = []
                    for session_data in sessions_data:
                        # Convert datetime strings back to objects
                        session_data['start_time'] = datetime.fromisoformat(session_data['start_time'])
                        if session_data.get('end_time'):
                            session_data['end_time'] = datetime.fromisoformat(session_data['end_time'])
                        sessions.append(AIWorkSession(**session_data))
                    return sessions
        except Exception as e:
            print(f"⚠️ Error loading AI sessions: {e}")
        return []

    def _save_ai_sessions(self):
        """Save AI work sessions to file"""
        try:
            sessions_data = []
            for session in self.ai_sessions:
                session_dict = asdict(session)
                session_dict['start_time'] = session.start_time.isoformat()
                if session.end_time:
                    session_dict['end_time'] = session.end_time.isoformat()
                sessions_data.append(session_dict)

            with open(self.sessions_file, 'w') as f:
                json.dump(sessions_data, f, indent=2)
        except Exception as e:
            print(f"⚠️ Error saving AI sessions: {e}")

    def get_current_context(self) -> Dict[str, Any]:
        """Get current project context for AI consumption"""
        return {
            "project_overview": {
                "name": self.context.project_name,
                "type": self.context.business_type,
                "phase": self.context.current_phase,
                "completion": f"{self.context.completion_percentage}%"
            },
            "active_work": {
                "current_features": self.context.active_features,
                "completed_recently": self.context.completed_features[-3:] if self.context.completed_features else [],
                "next_priorities": self.context.pending_features[:5] if self.context.pending_features else []
            },
            "technical_context": {
                "stack": self.context.technical_stack,
                "integrations": self.context.integration_points
            },
            "recent_ai_activity": self._get_recent_ai_activity()
        }

    def get_full_context(self) -> str:
        """Get comprehensive context formatted for AI consumption"""
        context = self.get_current_context()
        recent_work = self._get_recent_ai_work_summary()

        return f"""
PROJECT: {context['project_overview']['name']} - {context['project_overview']['type']}
CURRENT PHASE: {context['project_overview']['phase']} ({context['project_overview']['completion']} complete)

BUSINESS CONTEXT:
- Replacing Zoho Books/QuickBooks with custom AI-powered ERP
- Specializing in produce distribution with fractional inventory
- Voice-controlled operations ("Hey JARVIS, create invoice for El Patron")
- Complete local AI ownership for privacy
- Supporting 141 SKUs with complex pricing (1/2 case, 20# weight)
- Integration with Square POS for payment processing

CURRENT ACTIVE WORK:
{chr(10).join(f"- {feature}" for feature in context['active_work']['current_features'])}

RECENTLY COMPLETED:
{chr(10).join(f"- {feature}" for feature in context['active_work']['completed_recently'])}

NEXT PRIORITIES:
{chr(10).join(f"- {feature}" for feature in context['active_work']['next_priorities'])}

TECHNICAL STACK:
{chr(10).join(f"- {key}: {value}" for key, value in context['technical_context']['stack'].items())}

KEY INTEGRATIONS:
{chr(10).join(f"- {integration}" for integration in context['technical_context']['integrations'])}

RECENT AI TEAM ACTIVITY:
{recent_work}

PROJECT STRUCTURE:
- shared-library/: Core business logic and shared components
- local-server/: Backend APIs and database layer
- mobile-app/: Android app with voice commands
- desktop-app/: Employee interface
- ai-coordination-hub/: Multi-AI management system
"""

    def update_context(self, ai_response: Dict[str, Any]):
        """Update context based on AI work completion"""
        self.context.last_updated = datetime.now()

        # Extract updates from AI response
        if 'files_created' in ai_response and ai_response['files_created']:
            # Update completion percentage based on work done
            self.context.completion_percentage = min(
                self.context.completion_percentage + 2.0,
                95.0  # Cap at 95% until final testing
            )

        if 'follow_up_tasks' in ai_response and ai_response['follow_up_tasks']:
            # Add follow-up tasks to pending features if not already there
            for task in ai_response['follow_up_tasks']:
                if task not in self.context.pending_features:
                    self.context.pending_features.append(task)

        self._save_context()

    def start_ai_work_session(self, ai_name: str, task_description: str) -> str:
        """Start tracking an AI work session"""
        session = AIWorkSession(
            ai_name=ai_name,
            task_description=task_description,
            start_time=datetime.now()
        )

        self.ai_sessions.append(session)
        self._save_ai_sessions()

        return f"session_{len(self.ai_sessions) - 1}"

    def end_ai_work_session(self, session_id: str, output_summary: str = "",
                          files_modified: List[str] = None, follow_up_tasks: List[str] = None):
        """End an AI work session with results"""
        try:
            session_index = int(session_id.split('_')[1])
            if session_index < len(self.ai_sessions):
                session = self.ai_sessions[session_index]
                session.end_time = datetime.now()
                session.output_summary = output_summary
                session.files_modified = files_modified or []
                session.follow_up_tasks = follow_up_tasks or []

                self._save_ai_sessions()

                # Update overall context
                self.update_context({
                    'files_created': files_modified,
                    'follow_up_tasks': follow_up_tasks
                })

        except Exception as e:
            print(f"⚠️ Error ending AI session: {e}")

    def _get_recent_ai_activity(self) -> List[Dict[str, Any]]:
        """Get recent AI activity summary"""
        recent_sessions = [
            session for session in self.ai_sessions
            if session.start_time > datetime.now() - timedelta(hours=24)
        ]

        return [
            {
                "ai": session.ai_name,
                "task": session.task_description[:50] + "..." if len(session.task_description) > 50 else session.task_description,
                "status": "completed" if session.end_time else "in_progress",
                "files": len(session.files_modified) if session.files_modified else 0
            }
            for session in recent_sessions[-10:]  # Last 10 activities
        ]

    def _get_recent_ai_work_summary(self) -> str:
        """Get formatted summary of recent AI work"""
        recent_activity = self._get_recent_ai_activity()

        if not recent_activity:
            return "No recent AI activity recorded."

        summary_lines = []
        for activity in recent_activity:
            status_emoji = "✅" if activity["status"] == "completed" else "🔄"
            summary_lines.append(
                f"{status_emoji} {activity['ai'].title()}: {activity['task']} "
                f"({activity['files']} files {'modified' if activity['files'] else 'no changes'})"
            )

        return "\n".join(summary_lines)

    def get_ai_coordination_summary(self) -> Dict[str, Any]:
        """Get summary for AI coordination dashboard"""
        ai_stats = {}

        # Count sessions per AI in last 24 hours
        recent_cutoff = datetime.now() - timedelta(hours=24)
        for session in self.ai_sessions:
            if session.start_time > recent_cutoff:
                ai_name = session.ai_name
                if ai_name not in ai_stats:
                    ai_stats[ai_name] = {"completed": 0, "in_progress": 0, "files_modified": 0}

                if session.end_time:
                    ai_stats[ai_name]["completed"] += 1
                else:
                    ai_stats[ai_name]["in_progress"] += 1

                ai_stats[ai_name]["files_modified"] += len(session.files_modified) if session.files_modified else 0

        return {
            "project_status": {
                "phase": self.context.current_phase,
                "completion": self.context.completion_percentage,
                "active_features": len(self.context.active_features),
                "completed_features": len(self.context.completed_features),
                "pending_features": len(self.context.pending_features)
            },
            "ai_team_stats": ai_stats,
            "recent_activity": self._get_recent_ai_activity()
        }

    def add_completed_feature(self, feature_name: str):
        """Mark a feature as completed"""
        if feature_name in self.context.active_features:
            self.context.active_features.remove(feature_name)

        if feature_name in self.context.pending_features:
            self.context.pending_features.remove(feature_name)

        if feature_name not in self.context.completed_features:
            self.context.completed_features.append(feature_name)

        # Update completion percentage
        total_features = len(self.context.completed_features) + len(self.context.active_features) + len(self.context.pending_features)
        if total_features > 0:
            self.context.completion_percentage = (len(self.context.completed_features) / total_features) * 100

        self.context.last_updated = datetime.now()
        self._save_context()

    def add_active_feature(self, feature_name: str):
        """Mark a feature as actively being worked on"""
        if feature_name in self.context.pending_features:
            self.context.pending_features.remove(feature_name)

        if feature_name not in self.context.active_features:
            self.context.active_features.append(feature_name)

        self.context.last_updated = datetime.now()
        self._save_context()

    def get_integration_requirements(self) -> Dict[str, List[str]]:
        """Get current integration requirements between AI work"""
        return {
            "database_integrations": [
                "Customer data schema",
                "Product inventory schema",
                "Invoice generation schema",
                "Order tracking schema"
            ],
            "api_integrations": [
                "Square POS payment processing",
                "Voice recognition endpoint",
                "Mobile app authentication",
                "Inventory sync endpoints"
            ],
            "ui_integrations": [
                "Desktop employee interface",
                "Mobile voice command UI",
                "Dashboard data visualization",
                "Invoice generation forms"
            ],
            "mobile_integrations": [
                "Voice command processing",
                "GPS tracking for deliveries",
                "Offline mode capability",
                "Push notification system"
            ]
        }

    def export_context_for_ai(self, ai_name: str) -> str:
        """Export AI-specific context with relevant focus areas"""
        base_context = self.get_full_context()

        ai_specific_focus = {
            "claude": """
CLAUDE'S PRIMARY RESPONSIBILITIES:
- System architecture and scalable design
- Database schema and complex business logic
- Security implementation and data protection
- Code review and quality assurance
- Long-form implementation with detailed error handling
            """,
            "openai": """
OPENAI'S PRIMARY RESPONSIBILITIES:
- REST API development and endpoint creation
- Authentication and authorization systems
- Third-party integrations (Square POS, etc.)
- Testing frameworks and quality assurance
- Deployment automation and CI/CD pipelines
            """,
            "gemini": """
GEMINI'S PRIMARY RESPONSIBILITIES:
- User interface design and user experience
- Data visualization and dashboard creation
- Mobile app UI design and responsive layouts
- Data analysis and reporting systems
- Visual design and component libraries
            """,
            "grok": """
GROK'S PRIMARY RESPONSIBILITIES:
- Android mobile app development
- Voice command interface and speech recognition
- Creative feature ideation and innovation
- Rapid prototyping and experimental features
- Mobile-specific integrations and native functionality
            """
        }

        return base_context + ai_specific_focus.get(ai_name, "")

    def clear_old_sessions(self, days_old: int = 7):
        """Clean up old AI sessions to prevent file bloat"""
        cutoff_date = datetime.now() - timedelta(days=days_old)

        self.ai_sessions = [
            session for session in self.ai_sessions
            if session.start_time > cutoff_date
        ]

        self._save_ai_sessions()

    def backup_context(self) -> str:
        """Create backup of current context"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = self.context_file.parent / f"context_backup_{timestamp}.json"

        try:
            context_dict = asdict(self.context)
            context_dict['last_updated'] = self.context.last_updated.isoformat()

            with open(backup_file, 'w') as f:
                json.dump(context_dict, f, indent=2)

            return str(backup_file)
        except Exception as e:
            print(f"⚠️ Error creating context backup: {e}")
            return ""