// ============================================================
// Tool Plugin Registry
// Central registry for managing Red Team tools
// ============================================================

import { RedTeamTool, ToolCategory, ToolResult, Target } from '../types/index';

class ToolRegistryClass {
  private tools: Map<string, RedTeamTool> = new Map();
  private listeners: Array<() => void> = [];

  /**
   * Register a new tool with the registry.
   */
  register(tool: RedTeamTool): void {
    if (this.tools.has(tool.id)) {
      console.warn(`Tool "${tool.id}" is already registered. Overwriting.`);
    }
    this.tools.set(tool.id, tool);
    this.notifyListeners();
  }

  /**
   * Unregister a tool by ID.
   */
  unregister(toolId: string): boolean {
    const result = this.tools.delete(toolId);
    if (result) this.notifyListeners();
    return result;
  }

  /**
   * Get a tool by its ID.
   */
  getTool(toolId: string): RedTeamTool | undefined {
    return this.tools.get(toolId);
  }

  /**
   * Get all registered tools.
   */
  getAllTools(): RedTeamTool[] {
    return Array.from(this.tools.values());
  }

  /**
   * Get tools filtered by category.
   */
  getToolsByCategory(category: ToolCategory): RedTeamTool[] {
    return this.getAllTools().filter((tool) => tool.category === category);
  }

  /**
   * Get only enabled tools.
   */
  getEnabledTools(): RedTeamTool[] {
    return this.getAllTools().filter((tool) => tool.enabled);
  }

  /**
   * Enable or disable a tool.
   */
  setToolEnabled(toolId: string, enabled: boolean): void {
    const tool = this.tools.get(toolId);
    if (tool) {
      tool.enabled = enabled;
      this.notifyListeners();
    }
  }

  /**
   * Execute a tool with given parameters against a target.
   */
  async executeTool(
    toolId: string,
    params: Record<string, unknown>,
    target: Target,
    engagementId: string
  ): Promise<ToolResult> {
    const tool = this.tools.get(toolId);
    if (!tool) {
      throw new Error(`Tool "${toolId}" not found in registry.`);
    }
    if (!tool.enabled) {
      throw new Error(`Tool "${tool.name}" is disabled.`);
    }
    return tool.execute(params, target, engagementId);
  }

  /**
   * Get tool categories that have at least one tool registered.
   */
  getActiveCategories(): ToolCategory[] {
    const categories = new Set<ToolCategory>();
    this.tools.forEach((tool) => categories.add(tool.category));
    return Array.from(categories);
  }

  /**
   * Subscribe to registry changes.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l());
  }

  get count(): number {
    return this.tools.size;
  }
}

export const ToolRegistry = new ToolRegistryClass();
