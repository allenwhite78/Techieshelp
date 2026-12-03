import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'

/**
 * Coded tools. To add a new tool:
 * 1. Create src/apps/MyTool.tsx (a 'use client' component)
 * 2. Add it below, and add the same key to src/apps/options.ts
 * 3. In the admin, create an App with type "Built into this site" and pick the component
 */
export const appRegistry: Record<string, ComponentType> = {
  'cidr-planner': dynamic(() => import('./CidrPlanner')),
  placeholder: dynamic(() => import('./Placeholder')),
}
