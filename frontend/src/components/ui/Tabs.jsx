import * as React from "react"
import { motion } from "framer-motion"
import { cn } from "../../lib/utils"

const TabsContext = React.createContext({})

export const Tabs = ({ defaultValue, value, onValueChange, className, children }) => {
  const [activeTab, setActiveTab] = React.useState(value || defaultValue)

  React.useEffect(() => {
    if (value !== undefined) {
      setActiveTab(value)
    }
  }, [value])

  const handleTabChange = (val) => {
    if (value === undefined) {
      setActiveTab(val)
    }
    if (onValueChange) {
      onValueChange(val)
    }
  }

  return (
    <TabsContext.Provider value={{ activeTab, handleTabChange }}>
      <div className={cn("flex flex-col", className)}>
        {children}
      </div>
    </TabsContext.Provider>
  )
}

export const TabsList = ({ className, children }) => {
  return (
    <div className={cn("inline-flex h-10 items-center justify-center rounded-lg bg-[var(--c-card-inner)] p-1 text-[var(--c-text-muted)]", className)}>
      {children}
    </div>
  )
}

export const TabsTrigger = ({ value, className, children }) => {
  const { activeTab, handleTabChange } = React.useContext(TabsContext)
  const isActive = activeTab === value

  return (
    <button
      type="button"
      onClick={() => handleTabChange(value)}
      className={cn(
        "relative inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        isActive ? "text-[var(--c-text)] shadow-sm" : "hover:text-[var(--c-text)] hover:bg-[var(--c-nav-hover-bg)]",
        className
      )}
    >
      {isActive && (
        <motion.div
          layoutId="activeTab"
          className="absolute inset-0 z-0 bg-[var(--c-card)] rounded-md border border-[var(--c-border)]"
          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  )
}

export const TabsContent = ({ value, className, children }) => {
  const { activeTab } = React.useContext(TabsContext)
  if (activeTab !== value) return null

  return (
    <div className={cn("mt-2 ring-offset-[var(--c-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 animate-fade-in", className)}>
      {children}
    </div>
  )
}
