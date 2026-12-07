import * as React from "react"

import { cn } from "@/lib/utils"

type CardSectionProps = React.ComponentProps<"div">

interface CardProps extends CardSectionProps {
  size?: "default" | "sm"
}

// Render the card shell with spacing for the chosen size.
function Card(props: CardProps) {
  const { className, size = "default", ...divProps } = props
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
        className
      )}
      {...divProps}
    />
  )
}

// Lay out the card heading, description, and optional action.
function CardHeader(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...divProps}
    />
  )
}

// Render the card title with size-aware typography.
function CardTitle(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
        className
      )}
      {...divProps}
    />
  )
}

// Render supporting text beneath the card title.
function CardDescription(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...divProps}
    />
  )
}

// Place an action at the end of the card header.
function CardAction(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...divProps}
    />
  )
}

// Render the card body with horizontal padding.
function CardContent(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...divProps}
    />
  )
}

// Render the bottom section of the card.
function CardFooter(props: CardSectionProps) {
  const { className, ...divProps } = props
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)",
        className
      )}
      {...divProps}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
