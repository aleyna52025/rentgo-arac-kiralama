import { cn } from '../../utils/cn'

export default function Container({ as: Tag = 'div', className, children, ...props }) {
  return (
    <Tag className={cn('mx-auto w-full max-w-site px-5 md:px-6', className)} {...props}>
      {children}
    </Tag>
  )
}
