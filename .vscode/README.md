# VS Code Workspace Configuration

This folder contains settings and configuration files to optimize development in Visual Studio Code for this project.

## File Overview

- **.prettierignore**  
  Lists files and folders to exclude from Prettier formatting.

- **.prettierrc**  
  Defines Prettier formatting rules for code style consistency.

- **extensions.json**  
  Recommends VS Code extensions for this workspace. VS Code will prompt you to install these for enhanced productivity.

- **launch.json**  
  Contains debug configurations for running and debugging the project directly in VS Code.

- **settings.json**  
  Workspace-specific settings that override user settings, such as editor preferences and formatting options.

- **tasks.json**  
  Defines custom tasks (e.g., formatting with Prettier) that can be run from VS Code's Task Runner.

- **README.md**  
  This file. Documents the purpose of each configuration file in the `.vscode` folder.

---

## Usage

- Open the workspace in VS Code to automatically see recommended extensions.
- Use the Task Runner (`Ctrl+Shift+P` > `Run Task`) to execute predefined tasks.
- Debug the project using the configurations in `launch.json`.
- Code formatting and style are enforced by Prettier settings.

Refer to each configuration file for more details.
