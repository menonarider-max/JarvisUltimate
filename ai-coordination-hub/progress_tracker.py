"""
📊 PROGRESS TRACKER MODULE
Real-time monitoring and analytics for AI team coordination
"""

import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional, Tuple
from pathlib import Path
import pandas as pd
from dataclasses import dataclass, asdict
from enum import Enum

class TaskStatus(Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    BLOCKED = "blocked"
    CANCELLED = "cancelled"

class Priority(Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

@dataclass
class TaskRecord:
    """Individual task tracking record"""
    task_id: str
    description: str
    assigned_ai: str
    status: TaskStatus
    priority: Priority
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    estimated_hours: float = 0.0
    actual_hours: float = 0.0
    files_created: List[str] = None
    files_modified: List[str] = None
    dependencies: List[str] = None
    blockers: List[str] = None
    notes: str = ""

    def __post_init__(self):
        if self.files_created is None:
            self.files_created = []
        if self.files_modified is None:
            self.files_modified = []
        if self.dependencies is None:
            self.dependencies = []
        if self.blockers is None:
            self.blockers = []

@dataclass
class AIPerformanceMetrics:
    """AI performance tracking"""
    ai_name: str
    tasks_completed: int = 0
    tasks_in_progress: int = 0
    tasks_pending: int = 0
    total_hours_worked: float = 0.0
    average_task_completion_time: float = 0.0
    success_rate: float = 100.0
    specialization_score: float = 0.0
    collaboration_score: float = 0.0
    last_active: Optional[datetime] = None

class ProgressTracker:
    """
    Comprehensive progress tracking for multi-AI development
    Provides analytics, performance metrics, and coordination insights
    """

    def __init__(self, project_root: str = "/home/morales/JARVIS-PROJECT"):
        self.project_root = Path(project_root)
        self.data_dir = self.project_root / "ai-coordination-hub" / "progress_data"
        self.data_dir.mkdir(parents=True, exist_ok=True)

        self.tasks_file = self.data_dir / "tasks.json"
        self.metrics_file = self.data_dir / "ai_metrics.json"
        self.daily_logs_file = self.data_dir / "daily_logs.json"

        self.tasks: List[TaskRecord] = self._load_tasks()
        self.ai_metrics: Dict[str, AIPerformanceMetrics] = self._load_ai_metrics()
        self.daily_logs: List[Dict] = self._load_daily_logs()

        # Initialize AI metrics if empty
        if not self.ai_metrics:
            self._initialize_ai_metrics()

    def _initialize_ai_metrics(self):
        """Initialize performance metrics for all AIs"""
        ai_names = ["claude", "openai", "gemini", "grok"]
        for ai_name in ai_names:
            self.ai_metrics[ai_name] = AIPerformanceMetrics(ai_name=ai_name)
        self._save_ai_metrics()

    def _load_tasks(self) -> List[TaskRecord]:
        """Load task records from file"""
        try:
            if self.tasks_file.exists():
                with open(self.tasks_file, 'r') as f:
                    tasks_data = json.load(f)
                    tasks = []
                    for task_data in tasks_data:
                        # Convert datetime strings back to objects
                        task_data['created_at'] = datetime.fromisoformat(task_data['created_at'])
                        if task_data.get('started_at'):
                            task_data['started_at'] = datetime.fromisoformat(task_data['started_at'])
                        if task_data.get('completed_at'):
                            task_data['completed_at'] = datetime.fromisoformat(task_data['completed_at'])

                        # Convert enum strings back to enums
                        task_data['status'] = TaskStatus(task_data['status'])
                        task_data['priority'] = Priority(task_data['priority'])

                        tasks.append(TaskRecord(**task_data))
                    return tasks
        except Exception as e:
            print(f"⚠️ Error loading tasks: {e}")
        return []

    def _save_tasks(self):
        """Save task records to file"""
        try:
            tasks_data = []
            for task in self.tasks:
                task_dict = asdict(task)
                # Convert datetime objects to strings
                task_dict['created_at'] = task.created_at.isoformat()
                if task.started_at:
                    task_dict['started_at'] = task.started_at.isoformat()
                if task.completed_at:
                    task_dict['completed_at'] = task.completed_at.isoformat()

                # Convert enums to strings
                task_dict['status'] = task.status.value
                task_dict['priority'] = task.priority.value

                tasks_data.append(task_dict)

            with open(self.tasks_file, 'w') as f:
                json.dump(tasks_data, f, indent=2)
        except Exception as e:
            print(f"⚠️ Error saving tasks: {e}")

    def _load_ai_metrics(self) -> Dict[str, AIPerformanceMetrics]:
        """Load AI performance metrics from file"""
        try:
            if self.metrics_file.exists():
                with open(self.metrics_file, 'r') as f:
                    metrics_data = json.load(f)
                    metrics = {}
                    for ai_name, data in metrics_data.items():
                        if data.get('last_active'):
                            data['last_active'] = datetime.fromisoformat(data['last_active'])
                        metrics[ai_name] = AIPerformanceMetrics(**data)
                    return metrics
        except Exception as e:
            print(f"⚠️ Error loading AI metrics: {e}")
        return {}

    def _save_ai_metrics(self):
        """Save AI performance metrics to file"""
        try:
            metrics_data = {}
            for ai_name, metrics in self.ai_metrics.items():
                metrics_dict = asdict(metrics)
                if metrics.last_active:
                    metrics_dict['last_active'] = metrics.last_active.isoformat()
                metrics_data[ai_name] = metrics_dict

            with open(self.metrics_file, 'w') as f:
                json.dump(metrics_data, f, indent=2)
        except Exception as e:
            print(f"⚠️ Error saving AI metrics: {e}")

    def _load_daily_logs(self) -> List[Dict]:
        """Load daily activity logs"""
        try:
            if self.daily_logs_file.exists():
                with open(self.daily_logs_file, 'r') as f:
                    return json.load(f)
        except Exception as e:
            print(f"⚠️ Error loading daily logs: {e}")
        return []

    def _save_daily_logs(self):
        """Save daily activity logs"""
        try:
            with open(self.daily_logs_file, 'w') as f:
                json.dump(self.daily_logs, f, indent=2)
        except Exception as e:
            print(f"⚠️ Error saving daily logs: {e}")

    def create_task(self, description: str, assigned_ai: str, priority: Priority = Priority.MEDIUM,
                   estimated_hours: float = 2.0, dependencies: List[str] = None) -> str:
        """Create a new task and assign to AI"""
        task_id = f"task_{len(self.tasks) + 1}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        task = TaskRecord(
            task_id=task_id,
            description=description,
            assigned_ai=assigned_ai,
            status=TaskStatus.PENDING,
            priority=priority,
            created_at=datetime.now(),
            estimated_hours=estimated_hours,
            dependencies=dependencies or []
        )

        self.tasks.append(task)
        self._save_tasks()

        # Update AI metrics
        self.ai_metrics[assigned_ai].tasks_pending += 1
        self._save_ai_metrics()

        self._log_activity(f"Task created: {description[:50]}... assigned to {assigned_ai}")

        return task_id

    def start_task(self, task_id: str) -> bool:
        """Mark task as started"""
        task = self._find_task(task_id)
        if task and task.status == TaskStatus.PENDING:
            task.status = TaskStatus.IN_PROGRESS
            task.started_at = datetime.now()

            # Update AI metrics
            ai_name = task.assigned_ai
            self.ai_metrics[ai_name].tasks_pending -= 1
            self.ai_metrics[ai_name].tasks_in_progress += 1
            self.ai_metrics[ai_name].last_active = datetime.now()

            self._save_tasks()
            self._save_ai_metrics()

            self._log_activity(f"{ai_name.title()} started: {task.description[:50]}...")
            return True

        return False

    def complete_task(self, task_id: str, files_created: List[str] = None,
                     files_modified: List[str] = None, notes: str = "") -> bool:
        """Mark task as completed with results"""
        task = self._find_task(task_id)
        if task and task.status == TaskStatus.IN_PROGRESS:
            task.status = TaskStatus.COMPLETED
            task.completed_at = datetime.now()
            task.files_created = files_created or []
            task.files_modified = files_modified or []
            task.notes = notes

            # Calculate actual hours worked
            if task.started_at:
                duration = task.completed_at - task.started_at
                task.actual_hours = duration.total_seconds() / 3600

            # Update AI metrics
            ai_name = task.assigned_ai
            self.ai_metrics[ai_name].tasks_in_progress -= 1
            self.ai_metrics[ai_name].tasks_completed += 1
            self.ai_metrics[ai_name].total_hours_worked += task.actual_hours
            self.ai_metrics[ai_name].last_active = datetime.now()

            # Recalculate average completion time
            completed_tasks = [t for t in self.tasks if t.assigned_ai == ai_name and t.status == TaskStatus.COMPLETED]
            if completed_tasks:
                total_hours = sum(t.actual_hours for t in completed_tasks)
                self.ai_metrics[ai_name].average_task_completion_time = total_hours / len(completed_tasks)

            self._save_tasks()
            self._save_ai_metrics()

            self._log_activity(
                f"{ai_name.title()} completed: {task.description[:50]}... "
                f"({task.actual_hours:.1f}h, {len(files_created or [])} files created)"
            )
            return True

        return False

    def block_task(self, task_id: str, blockers: List[str]) -> bool:
        """Mark task as blocked"""
        task = self._find_task(task_id)
        if task:
            task.status = TaskStatus.BLOCKED
            task.blockers = blockers

            self._save_tasks()
            self._log_activity(f"Task blocked: {task.description[:50]}... (Blockers: {', '.join(blockers)})")
            return True

        return False

    def unblock_task(self, task_id: str) -> bool:
        """Remove blockers and set task back to in_progress or pending"""
        task = self._find_task(task_id)
        if task and task.status == TaskStatus.BLOCKED:
            task.blockers = []
            task.status = TaskStatus.IN_PROGRESS if task.started_at else TaskStatus.PENDING

            self._save_tasks()
            self._log_activity(f"Task unblocked: {task.description[:50]}...")
            return True

        return False

    def get_ai_dashboard_stats(self) -> Dict[str, Any]:
        """Get comprehensive dashboard statistics"""
        # Current task status counts
        status_counts = {
            "pending": len([t for t in self.tasks if t.status == TaskStatus.PENDING]),
            "in_progress": len([t for t in self.tasks if t.status == TaskStatus.IN_PROGRESS]),
            "completed": len([t for t in self.tasks if t.status == TaskStatus.COMPLETED]),
            "blocked": len([t for t in self.tasks if t.status == TaskStatus.BLOCKED])
        }

        # AI workload distribution
        ai_workload = {}
        for ai_name in ["claude", "openai", "gemini", "grok"]:
            ai_tasks = [t for t in self.tasks if t.assigned_ai == ai_name]
            ai_workload[ai_name] = {
                "pending": len([t for t in ai_tasks if t.status == TaskStatus.PENDING]),
                "in_progress": len([t for t in ai_tasks if t.status == TaskStatus.IN_PROGRESS]),
                "completed": len([t for t in ai_tasks if t.status == TaskStatus.COMPLETED]),
                "total_hours": self.ai_metrics.get(ai_name, AIPerformanceMetrics(ai_name)).total_hours_worked
            }

        # Recent activity (last 24 hours)
        recent_cutoff = datetime.now() - timedelta(hours=24)
        recent_tasks = [
            t for t in self.tasks
            if t.created_at > recent_cutoff or (t.completed_at and t.completed_at > recent_cutoff)
        ]

        # Project velocity (tasks completed per day over last week)
        week_ago = datetime.now() - timedelta(days=7)
        recent_completions = [
            t for t in self.tasks
            if t.completed_at and t.completed_at > week_ago
        ]
        daily_velocity = len(recent_completions) / 7

        return {
            "task_status": status_counts,
            "ai_workload": ai_workload,
            "recent_activity": len(recent_tasks),
            "daily_velocity": round(daily_velocity, 1),
            "total_tasks": len(self.tasks),
            "completion_rate": round(status_counts["completed"] / max(len(self.tasks), 1) * 100, 1)
        }

    def get_ai_performance_report(self, ai_name: str) -> Dict[str, Any]:
        """Get detailed performance report for specific AI"""
        if ai_name not in self.ai_metrics:
            return {"error": f"No metrics found for {ai_name}"}

        metrics = self.ai_metrics[ai_name]
        ai_tasks = [t for t in self.tasks if t.assigned_ai == ai_name]

        # Task type analysis
        task_types = {}
        for task in ai_tasks:
            # Simple task type classification
            description_lower = task.description.lower()
            if any(word in description_lower for word in ["api", "endpoint", "integration"]):
                task_type = "API Development"
            elif any(word in description_lower for word in ["ui", "interface", "design"]):
                task_type = "UI Design"
            elif any(word in description_lower for word in ["database", "schema", "model"]):
                task_type = "Database"
            elif any(word in description_lower for word in ["mobile", "android", "app"]):
                task_type = "Mobile"
            else:
                task_type = "General"

            task_types[task_type] = task_types.get(task_type, 0) + 1

        # Time analysis
        completed_tasks = [t for t in ai_tasks if t.status == TaskStatus.COMPLETED]
        estimation_accuracy = 0
        if completed_tasks:
            accuracy_scores = []
            for task in completed_tasks:
                if task.estimated_hours > 0:
                    accuracy = 1 - abs(task.actual_hours - task.estimated_hours) / task.estimated_hours
                    accuracy_scores.append(max(0, accuracy))
            estimation_accuracy = sum(accuracy_scores) / len(accuracy_scores) if accuracy_scores else 0

        return {
            "ai_name": ai_name.title(),
            "performance_metrics": asdict(metrics),
            "task_distribution": task_types,
            "estimation_accuracy": round(estimation_accuracy * 100, 1),
            "recent_tasks": [
                {
                    "description": task.description[:50] + "..." if len(task.description) > 50 else task.description,
                    "status": task.status.value,
                    "hours": round(task.actual_hours, 1) if task.actual_hours else 0
                }
                for task in sorted(ai_tasks, key=lambda x: x.created_at, reverse=True)[:5]
            ]
        }

    def get_project_timeline(self, days_back: int = 30) -> List[Dict[str, Any]]:
        """Get project timeline for specified number of days"""
        cutoff_date = datetime.now() - timedelta(days=days_back)
        timeline_tasks = [
            t for t in self.tasks
            if t.created_at > cutoff_date or (t.completed_at and t.completed_at > cutoff_date)
        ]

        timeline = []
        for task in sorted(timeline_tasks, key=lambda x: x.created_at):
            timeline.append({
                "date": task.created_at.strftime("%Y-%m-%d"),
                "event": "Task Created",
                "ai": task.assigned_ai,
                "description": task.description[:60] + "..." if len(task.description) > 60 else task.description,
                "priority": task.priority.value
            })

            if task.completed_at:
                timeline.append({
                    "date": task.completed_at.strftime("%Y-%m-%d"),
                    "event": "Task Completed",
                    "ai": task.assigned_ai,
                    "description": task.description[:60] + "..." if len(task.description) > 60 else task.description,
                    "duration": f"{task.actual_hours:.1f}h"
                })

        return sorted(timeline, key=lambda x: x["date"])

    def get_coordination_insights(self) -> Dict[str, Any]:
        """Get insights about AI coordination and collaboration"""
        insights = {
            "task_dependencies": [],
            "collaboration_opportunities": [],
            "bottlenecks": [],
            "recommendations": []
        }

        # Find tasks with dependencies
        dependent_tasks = [t for t in self.tasks if t.dependencies]
        for task in dependent_tasks:
            insights["task_dependencies"].append({
                "task": task.description[:50] + "...",
                "ai": task.assigned_ai,
                "depends_on": task.dependencies
            })

        # Identify potential bottlenecks (blocked tasks)
        blocked_tasks = [t for t in self.tasks if t.status == TaskStatus.BLOCKED]
        for task in blocked_tasks:
            insights["bottlenecks"].append({
                "task": task.description[:50] + "...",
                "ai": task.assigned_ai,
                "blockers": task.blockers
            })

        # AI workload balance analysis
        workloads = {}
        for ai_name in ["claude", "openai", "gemini", "grok"]:
            active_tasks = len([t for t in self.tasks if t.assigned_ai == ai_name and t.status in [TaskStatus.PENDING, TaskStatus.IN_PROGRESS]])
            workloads[ai_name] = active_tasks

        # Identify overloaded and underutilized AIs
        max_workload = max(workloads.values()) if workloads else 0
        min_workload = min(workloads.values()) if workloads else 0

        if max_workload - min_workload > 2:
            overloaded = [ai for ai, load in workloads.items() if load == max_workload]
            underutilized = [ai for ai, load in workloads.items() if load == min_workload]

            insights["recommendations"].append({
                "type": "workload_balance",
                "message": f"Consider redistributing tasks from {', '.join(overloaded)} to {', '.join(underutilized)}"
            })

        return insights

    def _find_task(self, task_id: str) -> Optional[TaskRecord]:
        """Find task by ID"""
        for task in self.tasks:
            if task.task_id == task_id:
                return task
        return None

    def _log_activity(self, message: str):
        """Log activity with timestamp"""
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "message": message
        }

        self.daily_logs.append(log_entry)

        # Keep only last 100 log entries
        if len(self.daily_logs) > 100:
            self.daily_logs = self.daily_logs[-100:]

        self._save_daily_logs()

    def log_task_completion(self, ai_name: str, task_description: str):
        """Simple task completion logging (for compatibility with main.py)"""
        # Create and immediately complete a task record
        task_id = self.create_task(task_description, ai_name, Priority.MEDIUM)
        self.start_task(task_id)
        self.complete_task(task_id, notes="Completed via coordination hub")

    def export_progress_report(self) -> str:
        """Export comprehensive progress report"""
        report_data = {
            "generated_at": datetime.now().isoformat(),
            "dashboard_stats": self.get_ai_dashboard_stats(),
            "ai_performance": {
                ai_name: self.get_ai_performance_report(ai_name)
                for ai_name in ["claude", "openai", "gemini", "grok"]
            },
            "timeline": self.get_project_timeline(),
            "coordination_insights": self.get_coordination_insights()
        }

        report_file = self.data_dir / f"progress_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"

        try:
            with open(report_file, 'w') as f:
                json.dump(report_data, f, indent=2)
            return str(report_file)
        except Exception as e:
            print(f"⚠️ Error exporting progress report: {e}")
            return ""

    def cleanup_old_data(self, days_old: int = 30):
        """Clean up old task records and logs"""
        cutoff_date = datetime.now() - timedelta(days=days_old)

        # Keep completed tasks for history, remove only very old cancelled/failed tasks
        self.tasks = [
            task for task in self.tasks
            if task.created_at > cutoff_date or task.status != TaskStatus.CANCELLED
        ]

        # Clean old daily logs
        cutoff_timestamp = cutoff_date.isoformat()
        self.daily_logs = [
            log for log in self.daily_logs
            if log.get("timestamp", "") > cutoff_timestamp
        ]

        self._save_tasks()
        self._save_daily_logs()