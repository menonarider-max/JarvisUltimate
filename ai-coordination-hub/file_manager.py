"""
📁 FILE MANAGER MODULE
Handles real file creation, modification, and management for AI outputs
"""

import os
import re
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime
import tempfile
import shutil

class AIFileManager:
    """
    Manages file creation and modification for AI outputs
    Ensures proper file placement, naming, and organization
    """

    def __init__(self, project_root: str = "/home/morales/JARVIS-PROJECT"):
        self.project_root = Path(project_root)
        self.ai_directories = {
            "claude": {
                "primary": ["shared-library", "docs/architecture"],
                "secondary": ["local-server/services", "database"]
            },
            "openai": {
                "primary": ["local-server/api", "local-server/routes", "local-server/middleware"],
                "secondary": ["docs/api"]
            },
            "gemini": {
                "primary": ["mobile-app/ui", "desktop-app/components", "docs/user-guides"],
                "secondary": ["shared-library/models"]
            },
            "grok": {
                "primary": ["mobile-app/voice", "mobile-app/services"],
                "secondary": ["mobile-app/components"]
            }
        }

    def extract_files_from_response(self, ai_response: str) -> List[Dict[str, str]]:
        """
        Extract file content from AI response using various patterns
        """
        files = []

        # Pattern 1: # File: path.ext (with or without code blocks)
        file_comment_pattern = r'#\s*File:\s*([^\n]+\.(?:py|sql|js|kt|xml|json|yaml|md|html|css))\s*\n(.*?)(?=\n#|$)'
        matches1 = re.findall(file_comment_pattern, ai_response, re.DOTALL | re.IGNORECASE)

        for file_path, content in matches1:
            files.append({
                'path': file_path.strip(),
                'content': content.strip(),
                'type': 'comment_file'
            })

        # Pattern 2: Code blocks with filename hints
        code_block_pattern = r'```(?:python|sql|javascript|kotlin|xml|json|yaml|md)?\s*(?:#\s*)?([^\n]+\.(?:py|sql|js|kt|xml|json|yaml|md|html|css))\s*\n(.*?)```'
        matches2 = re.findall(code_block_pattern, ai_response, re.DOTALL | re.IGNORECASE)

        for file_path, content in matches2:
            # Skip if already found
            file_path_clean = file_path.strip()
            if file_path_clean not in [f['path'] for f in files]:
                files.append({
                    'path': file_path_clean,
                    'content': content.strip(),
                    'type': 'code_block'
                })

        # Pattern 3: Simple SQL blocks (for database schemas)
        sql_only_pattern = r'```sql\s*\n(CREATE TABLE.*?)```'
        sql_matches = re.findall(sql_only_pattern, ai_response, re.DOTALL | re.IGNORECASE)

        for i, content in enumerate(sql_matches):
            if content.strip():
                # Generate filename from content
                table_match = re.search(r'CREATE TABLE\s+(\w+)', content, re.IGNORECASE)
                table_name = table_match.group(1) if table_match else f'schema_{i+1}'

                filename = f"{table_name}_schema.sql"
                # Skip if already found
                if filename not in [f['path'] for f in files]:
                    files.append({
                        'path': f"shared-library/database/{filename}",
                        'content': content.strip(),
                        'type': 'sql_auto'
                    })

        return files

    def determine_file_location(self, file_path: str, ai_name: str, content: str) -> str:
        """
        Determine the optimal location for a file based on AI specialization and content
        """
        file_path = file_path.strip('/')

        # If absolute path within project, use as-is
        if file_path.startswith(('shared-library/', 'local-server/', 'mobile-app/', 'desktop-app/', 'docs/')):
            return file_path

        # Determine by file extension and AI specialization
        file_ext = Path(file_path).suffix.lower()
        filename = Path(file_path).name

        # AI-specific directory mapping
        ai_dirs = self.ai_directories.get(ai_name, {"primary": ["shared-library/core"]})

        if file_ext in ['.py']:
            if 'model' in filename.lower() or 'schema' in content.lower():
                return f"shared-library/models/{filename}"
            elif 'api' in filename.lower() or 'endpoint' in content.lower():
                return f"local-server/api/{filename}"
            elif ai_name == 'claude':
                return f"shared-library/core/{filename}"
            else:
                return f"{ai_dirs['primary'][0]}/{filename}"

        elif file_ext in ['.sql']:
            return f"shared-library/database/{filename}"

        elif file_ext in ['.js', '.ts']:
            if ai_name == 'gemini':
                return f"desktop-app/components/{filename}"
            else:
                return f"local-server/routes/{filename}"

        elif file_ext in ['.kt', '.java']:
            return f"mobile-app/services/{filename}"

        elif file_ext in ['.xml', '.html']:
            if ai_name == 'gemini':
                return f"mobile-app/ui/{filename}"
            else:
                return f"desktop-app/views/{filename}"

        elif file_ext in ['.md']:
            return f"docs/{ai_name}/{filename}"

        else:
            # Default to AI's primary directory
            return f"{ai_dirs['primary'][0]}/{filename}"

    def create_file(self, file_path: str, content: str, ai_name: str) -> Tuple[bool, str]:
        """
        Create a file with the given content
        """
        try:
            # Determine full path
            full_path = self.project_root / file_path

            # Create directory if it doesn't exist
            full_path.parent.mkdir(parents=True, exist_ok=True)

            # Add AI attribution header
            header = self._generate_file_header(ai_name, file_path)

            # Detect file type and add appropriate header
            file_ext = full_path.suffix.lower()
            if file_ext in ['.py']:
                final_content = f'"""\n{header}\n"""\n\n{content}'
            elif file_ext in ['.js', '.ts']:
                final_content = f'/**\n * {header}\n */\n\n{content}'
            elif file_ext in ['.sql']:
                final_content = f'-- {header}\n\n{content}'
            elif file_ext in ['.md']:
                final_content = f'<!-- {header} -->\n\n{content}'
            else:
                final_content = content

            # Write file
            with open(full_path, 'w', encoding='utf-8') as f:
                f.write(final_content)

            return True, str(full_path)

        except Exception as e:
            return False, f"Error creating file {file_path}: {str(e)}"

    def _generate_file_header(self, ai_name: str, file_path: str) -> str:
        """
        Generate AI attribution header for files
        """
        ai_emojis = {
            "claude": "🏗️",
            "openai": "🚀",
            "gemini": "🎨",
            "grok": "⚡"
        }

        emoji = ai_emojis.get(ai_name, "🤖")
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        return f"{emoji} Generated by {ai_name.title()} AI | JARVIS ERP System | {timestamp}"

    def save_ai_files(self, ai_response: str, ai_name: str) -> Tuple[List[str], List[str]]:
        """
        Extract and save all files from AI response
        Returns: (created_files, errors)
        """
        created_files = []
        errors = []

        # Extract files from response
        extracted_files = self.extract_files_from_response(ai_response)

        for file_info in extracted_files:
            # Determine optimal file location
            optimal_path = self.determine_file_location(
                file_info['path'],
                ai_name,
                file_info['content']
            )

            # Create the file
            success, result = self.create_file(optimal_path, file_info['content'], ai_name)

            if success:
                created_files.append(result)
            else:
                errors.append(result)

        return created_files, errors

    def get_project_files(self, max_depth: int = 3) -> Dict[str, List[Dict]]:
        """
        Scan project directory and return organized file listing
        """
        file_structure = {
            "shared-library": [],
            "local-server": [],
            "mobile-app": [],
            "desktop-app": [],
            "docs": [],
            "ai-coordination-hub": []
        }

        for category in file_structure.keys():
            category_path = self.project_root / category
            if category_path.exists():
                files = self._scan_directory(category_path, max_depth)
                file_structure[category] = files

        return file_structure

    def _scan_directory(self, directory: Path, max_depth: int, current_depth: int = 0) -> List[Dict]:
        """
        Recursively scan directory for files
        """
        files = []

        if current_depth >= max_depth:
            return files

        try:
            for item in directory.iterdir():
                if item.is_file():
                    # Get file info
                    stat = item.stat()
                    files.append({
                        "name": item.name,
                        "path": str(item.relative_to(self.project_root)),
                        "size": stat.st_size,
                        "modified": datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M"),
                        "type": "file",
                        "extension": item.suffix.lower()
                    })
                elif item.is_dir() and not item.name.startswith('.'):
                    # Recurse into subdirectory
                    subfiles = self._scan_directory(item, max_depth, current_depth + 1)
                    if subfiles:  # Only include if has files
                        files.extend(subfiles)

        except PermissionError:
            pass  # Skip directories we can't access

        return files

    def get_ai_file_stats(self) -> Dict[str, Any]:
        """
        Get statistics about AI-generated files
        """
        files = self.get_project_files()

        stats = {
            "total_files": 0,
            "by_category": {},
            "by_ai": {"claude": 0, "openai": 0, "gemini": 0, "grok": 0, "unknown": 0},
            "by_type": {},
            "recent_files": []
        }

        all_files = []
        for category, file_list in files.items():
            stats["by_category"][category] = len(file_list)
            stats["total_files"] += len(file_list)

            for file_info in file_list:
                all_files.append({**file_info, "category": category})

                # Count by extension
                ext = file_info.get("extension", "").lower()
                stats["by_type"][ext] = stats["by_type"].get(ext, 0) + 1

        # Sort by modification time for recent files
        all_files.sort(key=lambda x: x.get("modified", ""), reverse=True)
        stats["recent_files"] = all_files[:10]  # Last 10 files

        return stats

    def cleanup_empty_directories(self):
        """
        Remove empty directories from project structure
        """
        removed = []

        for category in ["shared-library", "local-server", "mobile-app", "desktop-app", "docs"]:
            category_path = self.project_root / category
            if category_path.exists():
                removed.extend(self._remove_empty_dirs(category_path))

        return removed

    def _remove_empty_dirs(self, directory: Path) -> List[str]:
        """
        Recursively remove empty directories
        """
        removed = []

        try:
            for item in directory.iterdir():
                if item.is_dir():
                    # Recurse first
                    removed.extend(self._remove_empty_dirs(item))

                    # Try to remove if empty
                    try:
                        if not any(item.iterdir()):
                            item.rmdir()
                            removed.append(str(item))
                    except OSError:
                        pass  # Directory not empty or can't remove

        except PermissionError:
            pass

        return removed