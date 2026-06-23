"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface InputOTPContextValue {
  value: string;
  focused: boolean;
  maxLength: number;
}

const InputOTPContext = React.createContext<InputOTPContextValue | null>(null);

interface InputOTPProps {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  className?: string;
  children?: React.ReactNode;
}

export const InputOTP = ({ value, onChange, maxLength = 8, children, className }: InputOTPProps) => {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [focused, setFocused] = React.useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, maxLength);
    onChange(val);
  };

  return (
    <InputOTPContext.Provider value={{ value, focused, maxLength }}>
      <div 
        className={cn("relative flex items-center gap-2 cursor-text", className)}
        onClick={() => inputRef.current?.focus()}
      >
        {/* Hidden native input to receive typing */}
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={maxLength}
          value={value}
          onChange={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 w-full h-full opacity-0 z-50 pointer-events-auto cursor-text disabled:cursor-not-allowed"
        />
        {children}
      </div>
    </InputOTPContext.Provider>
  );
};

export const InputOTPGroup = ({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex items-center", className)} {...props}>
    {children}
  </div>
);

export const InputOTPSlot = ({ index, className, ...props }: React.HTMLAttributes<HTMLDivElement> & { index: number }) => {
  const context = React.useContext(InputOTPContext);
  if (!context) {
    throw new Error("InputOTPSlot must be used within InputOTP");
  }

  const { value, focused, maxLength } = context;
  const char = value[index] || "";
  const isCurrent = value.length === index;
  const isLast = value.length === maxLength && index === maxLength - 1;
  const isActive = focused && (isCurrent || isLast);

  return (
    <div
      className={cn(
        "relative flex h-10 w-10 items-center justify-center border-y border-r border-input text-sm shadow-sm transition-all first:rounded-l-md first:border-l last:rounded-r-md bg-background text-foreground pointer-events-none",
        isActive && "z-10 ring-1 ring-ring border-ring",
        className
      )}
      {...props}
    >
      {char}
      {isActive && !char && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-foreground duration-1000" />
        </div>
      )}
    </div>
  );
};

export const InputOTPSeparator = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("text-muted-foreground mx-1", className)} {...props}>-</div>
);
