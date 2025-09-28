import { motion } from 'framer-motion';
import { forwardRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  isActive?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  isActive = false,
  ...props
}, ref) => {
  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3',
    lg: 'px-8 py-4 text-lg',
  };

  const variantClasses = {
    primary: 'art-deco-button',
    secondary: 'art-deco-button bg-navy-600 text-artdeco-secondary border-artdeco-secondary hover:bg-navy-500',
    outline: 'border-2 border-artdeco-primary text-artdeco-primary bg-transparent hover:bg-artdeco-primary hover:text-navy-800',
  };

  const activeClass = isActive ? 'active' : '';

  return (
    <motion.button
      ref={ref}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`${variantClasses[variant]} ${sizeClasses[size]} ${activeClass} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
});