// screening 1.0.0: its page module, built from src/ by scripts/page-module.mjs (Vite, Tailwind). Not to
// be edited: change src/ and build it again. React, Studio's modules and @deducia/film/page are the page's own.
import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import * as React from "react";
import { forwardRef, createElement, StrictMode } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { SpeedFace, mediaButton, PLAYBACK_SPEEDS, Preview, REGION_MIN_PX, Player, filmOf, filmReference, filmRefOf, momentRef, Icon as Icon$1, PATH_PAUSE, PATH_PLAY, VolumeControl, FullscreenButton, filmClipKind, regionRef } from "@deducia/film/page";
import { addPluginWords, chat, links, toast, help } from "openfilm/studio";
import { useProject, useBlock, useProvide, useT } from "openfilm/studio/react";
import { Tooltip } from "openfilm/studio/ui";
const css = `/* tailwindcss v4.3.3 | MIT License */
@layer properties {
  @supports (((-webkit-hyphens: none)) and (not (margin-trim: inline))) or ((-moz-orient: inline) and (not (color: rgb(from red r g b)))) {
    *, :before, :after, ::backdrop {
      --tw-translate-x: 0;
      --tw-translate-y: 0;
      --tw-translate-z: 0;
      --tw-scale-x: 1;
      --tw-scale-y: 1;
      --tw-scale-z: 1;
      --tw-border-style: solid;
      --tw-gradient-position: initial;
      --tw-gradient-from: #0000;
      --tw-gradient-via: #0000;
      --tw-gradient-to: #0000;
      --tw-gradient-stops: initial;
      --tw-gradient-via-stops: initial;
      --tw-gradient-from-position: 0%;
      --tw-gradient-via-position: 50%;
      --tw-gradient-to-position: 100%;
      --tw-leading: initial;
      --tw-font-weight: initial;
      --tw-tracking: initial;
      --tw-ordinal: initial;
      --tw-slashed-zero: initial;
      --tw-numeric-figure: initial;
      --tw-numeric-spacing: initial;
      --tw-numeric-fraction: initial;
      --tw-shadow: 0 0 #0000;
      --tw-shadow-color: initial;
      --tw-shadow-alpha: 100%;
      --tw-inset-shadow: 0 0 #0000;
      --tw-inset-shadow-color: initial;
      --tw-inset-shadow-alpha: 100%;
      --tw-ring-color: initial;
      --tw-ring-shadow: 0 0 #0000;
      --tw-inset-ring-color: initial;
      --tw-inset-ring-shadow: 0 0 #0000;
      --tw-ring-inset: initial;
      --tw-ring-offset-width: 0px;
      --tw-ring-offset-color: #fff;
      --tw-ring-offset-shadow: 0 0 #0000;
      --tw-backdrop-blur: initial;
      --tw-backdrop-brightness: initial;
      --tw-backdrop-contrast: initial;
      --tw-backdrop-grayscale: initial;
      --tw-backdrop-hue-rotate: initial;
      --tw-backdrop-invert: initial;
      --tw-backdrop-opacity: initial;
      --tw-backdrop-saturate: initial;
      --tw-backdrop-sepia: initial;
      --tw-duration: initial;
      --tw-blur: initial;
      --tw-brightness: initial;
      --tw-contrast: initial;
      --tw-grayscale: initial;
      --tw-hue-rotate: initial;
      --tw-invert: initial;
      --tw-opacity: initial;
      --tw-saturate: initial;
      --tw-sepia: initial;
      --tw-drop-shadow: initial;
      --tw-drop-shadow-color: initial;
      --tw-drop-shadow-alpha: 100%;
      --tw-drop-shadow-size: initial;
    }
  }
}

@layer theme {
  :root, :host {
    --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", Arial,
    sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New",
    monospace;
    --color-black: #000;
    --color-white: #fff;
    --spacing: .25rem;
    --font-weight-medium: 500;
    --font-weight-semibold: 600;
    --font-weight-bold: 700;
    --tracking-wide: .025em;
    --animate-ping: ping 1s cubic-bezier(0, 0, .2, 1) infinite;
    --blur-xl: 24px;
    --default-transition-duration: .15s;
    --default-transition-timing-function: cubic-bezier(.4, 0, .2, 1);
  }
}

@layer base, components;

@layer utilities {
  .pointer-events-none {
    pointer-events: none;
  }

  .absolute {
    position: absolute;
  }

  .relative {
    position: relative;
  }

  .-inset-\\[2px\\] {
    inset: -2px;
  }

  .inset-0 {
    inset: 0;
  }

  .inset-x-0 {
    inset-inline: 0;
  }

  .inset-y-0 {
    inset-block: 0;
  }

  .inset-y-\\[1px\\] {
    inset-block: 1px;
  }

  .-top-\\[7px\\] {
    top: -7px;
  }

  .-top-\\[10px\\] {
    top: -10px;
  }

  .top-0 {
    top: 0;
  }

  .top-1\\/2 {
    top: 50%;
  }

  .top-4 {
    top: calc(var(--spacing) * 4);
  }

  .top-\\[22\\%\\] {
    top: 22%;
  }

  .top-full {
    top: 100%;
  }

  .-right-\\[7px\\] {
    right: -7px;
  }

  .-right-\\[10px\\] {
    right: -10px;
  }

  .right-0 {
    right: 0;
  }

  .-bottom-\\[14px\\] {
    bottom: -14px;
  }

  .bottom-0 {
    bottom: 0;
  }

  .bottom-\\[44px\\] {
    bottom: 44px;
  }

  .bottom-full {
    bottom: 100%;
  }

  .-left-\\[10px\\] {
    left: -10px;
  }

  .left-1\\/2 {
    left: 50%;
  }

  .left-\\[18\\%\\] {
    left: 18%;
  }

  .left-\\[22\\%\\] {
    left: 22%;
  }

  .left-\\[46\\%\\] {
    left: 46%;
  }

  .left-\\[48\\%\\] {
    left: 48%;
  }

  .left-\\[52\\%\\] {
    left: 52%;
  }

  .z-10 {
    z-index: 10;
  }

  .z-30 {
    z-index: 30;
  }

  .z-40 {
    z-index: 40;
  }

  .-mx-1\\.5 {
    margin-inline: calc(var(--spacing) * -1.5);
  }

  .mx-auto {
    margin-inline: auto;
  }

  .-mt-px {
    margin-top: -1px;
  }

  .mt-1 {
    margin-top: var(--spacing);
  }

  .mt-5 {
    margin-top: calc(var(--spacing) * 5);
  }

  .mt-\\[4px\\] {
    margin-top: 4px;
  }

  .mt-\\[16px\\] {
    margin-top: 16px;
  }

  .mb-1\\.5 {
    margin-bottom: calc(var(--spacing) * 1.5);
  }

  .mb-3 {
    margin-bottom: calc(var(--spacing) * 3);
  }

  .mb-\\[3px\\] {
    margin-bottom: 3px;
  }

  .ml-1\\.5 {
    margin-left: calc(var(--spacing) * 1.5);
  }

  .block {
    display: block;
  }

  .contents {
    display: contents;
  }

  .flex {
    display: flex;
  }

  .grid {
    display: grid;
  }

  .hidden {
    display: none;
  }

  .h-0 {
    height: 0;
  }

  .h-5 {
    height: calc(var(--spacing) * 5);
  }

  .h-6 {
    height: calc(var(--spacing) * 6);
  }

  .h-8 {
    height: calc(var(--spacing) * 8);
  }

  .h-10 {
    height: calc(var(--spacing) * 10);
  }

  .h-\\[4px\\] {
    height: 4px;
  }

  .h-\\[5px\\] {
    height: 5px;
  }

  .h-\\[11px\\] {
    height: 11px;
  }

  .h-\\[13px\\] {
    height: 13px;
  }

  .h-\\[14px\\] {
    height: 14px;
  }

  .h-\\[18px\\] {
    height: 18px;
  }

  .h-\\[22px\\] {
    height: 22px;
  }

  .h-\\[50\\%\\] {
    height: 50%;
  }

  .h-\\[60\\%\\] {
    height: 60%;
  }

  .h-\\[60px\\] {
    height: 60px;
  }

  .h-\\[84px\\] {
    height: 84px;
  }

  .h-full {
    height: 100%;
  }

  .min-h-0 {
    min-height: 0;
  }

  .w-0 {
    width: 0;
  }

  .w-5 {
    width: calc(var(--spacing) * 5);
  }

  .w-\\[1\\.5px\\] {
    width: 1.5px;
  }

  .w-\\[2px\\] {
    width: 2px;
  }

  .w-\\[11px\\] {
    width: 11px;
  }

  .w-\\[14px\\] {
    width: 14px;
  }

  .w-\\[18px\\] {
    width: 18px;
  }

  .w-\\[26\\%\\] {
    width: 26%;
  }

  .w-\\[30\\%\\] {
    width: 30%;
  }

  .w-\\[38\\%\\] {
    width: 38%;
  }

  .w-\\[40\\%\\] {
    width: 40%;
  }

  .w-\\[60\\%\\] {
    width: 60%;
  }

  .w-\\[85\\%\\] {
    width: 85%;
  }

  .w-\\[106px\\] {
    width: 106px;
  }

  .w-full {
    width: 100%;
  }

  .w-px {
    width: 1px;
  }

  .min-w-0 {
    min-width: 0;
  }

  .min-w-5 {
    min-width: calc(var(--spacing) * 5);
  }

  .min-w-6 {
    min-width: calc(var(--spacing) * 6);
  }

  .min-w-\\[13px\\] {
    min-width: 13px;
  }

  .min-w-\\[18px\\] {
    min-width: 18px;
  }

  .min-w-\\[150px\\] {
    min-width: 150px;
  }

  .flex-1 {
    flex: 1;
  }

  .shrink-0 {
    flex-shrink: 0;
  }

  .-translate-x-1\\/2 {
    --tw-translate-x: calc(calc(1 / 2 * 100%) * -1);
    translate: var(--tw-translate-x) var(--tw-translate-y);
  }

  .translate-x-\\[30\\%\\] {
    --tw-translate-x: 30%;
    translate: var(--tw-translate-x) var(--tw-translate-y);
  }

  .-translate-y-1\\/2 {
    --tw-translate-y: calc(calc(1 / 2 * 100%) * -1);
    translate: var(--tw-translate-x) var(--tw-translate-y);
  }

  .scale-110 {
    --tw-scale-x: 110%;
    --tw-scale-y: 110%;
    --tw-scale-z: 110%;
    scale: var(--tw-scale-x) var(--tw-scale-y);
  }

  .animate-ping {
    animation: var(--animate-ping);
  }

  .cursor-crosshair {
    cursor: crosshair;
  }

  .cursor-default {
    cursor: default;
  }

  .cursor-pointer {
    cursor: pointer;
  }

  .touch-none {
    touch-action: none;
  }

  .grid-cols-2 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .grid-cols-4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .flex-col {
    flex-direction: column;
  }

  .place-items-center {
    place-items: center;
  }

  .items-center {
    align-items: center;
  }

  .justify-between {
    justify-content: space-between;
  }

  .justify-center {
    justify-content: center;
  }

  .gap-0\\.5 {
    gap: calc(var(--spacing) * .5);
  }

  .gap-1 {
    gap: var(--spacing);
  }

  .gap-1\\.5 {
    gap: calc(var(--spacing) * 1.5);
  }

  .gap-2 {
    gap: calc(var(--spacing) * 2);
  }

  .gap-3 {
    gap: calc(var(--spacing) * 3);
  }

  .gap-4 {
    gap: calc(var(--spacing) * 4);
  }

  .gap-x-10 {
    column-gap: calc(var(--spacing) * 10);
  }

  .gap-y-2 {
    row-gap: calc(var(--spacing) * 2);
  }

  .truncate {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }

  .overflow-hidden {
    overflow: hidden;
  }

  .rounded {
    border-radius: .25rem;
  }

  .rounded-\\[2px\\] {
    border-radius: 2px;
  }

  .rounded-\\[3px\\] {
    border-radius: 3px;
  }

  .rounded-\\[4px\\] {
    border-radius: 4px;
  }

  .rounded-\\[5px\\] {
    border-radius: 5px;
  }

  .rounded-\\[6px\\] {
    border-radius: 6px;
  }

  .rounded-\\[8px\\] {
    border-radius: 8px;
  }

  .rounded-\\[10px\\] {
    border-radius: 10px;
  }

  .rounded-full {
    border-radius: 3.40282e38px;
  }

  .rounded-t-full {
    border-top-left-radius: 3.40282e38px;
    border-top-right-radius: 3.40282e38px;
  }

  .border {
    border-style: var(--tw-border-style);
    border-width: 1px;
  }

  .border-2 {
    border-style: var(--tw-border-style);
    border-width: 2px;
  }

  .border-\\[1\\.5px\\] {
    border-style: var(--tw-border-style);
    border-width: 1.5px;
  }

  .border-x-\\[4px\\] {
    border-inline-style: var(--tw-border-style);
    border-inline-width: 4px;
  }

  .border-t-\\[5px\\] {
    border-top-style: var(--tw-border-style);
    border-top-width: 5px;
  }

  .border-r {
    border-right-style: var(--tw-border-style);
    border-right-width: 1px;
  }

  .border-dashed {
    --tw-border-style: dashed;
    border-style: dashed;
  }

  .border-\\[color\\:var\\(--accent\\)\\] {
    border-color: var(--accent);
  }

  .border-\\[color\\:var\\(--border-strong\\)\\] {
    border-color: var(--border-strong);
  }

  .border-\\[var\\(--accent\\)\\] {
    border-color: var(--accent);
  }

  .border-black\\/30 {
    border-color: #0000004d;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .border-black\\/30 {
      border-color: color-mix(in oklab, var(--color-black) 30%, transparent);
    }
  }

  .border-x-transparent {
    border-inline-color: #0000;
  }

  .border-t-\\[var\\(--accent\\)\\] {
    border-top-color: var(--accent);
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_14\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_14\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 14%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_16\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_16\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 16%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_18\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_18\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 18%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_22\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_22\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 22%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_32\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_32\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 32%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_34\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_34\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 34%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_40\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_40\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 40%,transparent);
    }
  }

  .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_42\\%\\,transparent\\)\\] {
    background-color: var(--accent);
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-\\[color-mix\\(in_srgb\\,var\\(--accent\\)_42\\%\\,transparent\\)\\] {
      background-color: color-mix(in srgb,var(--accent) 42%,transparent);
    }
  }

  .bg-\\[var\\(--accent\\)\\] {
    background-color: var(--accent);
  }

  .bg-\\[var\\(--bg-raised\\)\\] {
    background-color: var(--bg-raised);
  }

  .bg-\\[var\\(--bg-viewer\\)\\] {
    background-color: var(--bg-viewer);
  }

  .bg-black {
    background-color: var(--color-black);
  }

  .bg-black\\/35 {
    background-color: #00000059;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-black\\/35 {
      background-color: color-mix(in oklab, var(--color-black) 35%, transparent);
    }
  }

  .bg-black\\/40 {
    background-color: #0006;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-black\\/40 {
      background-color: color-mix(in oklab, var(--color-black) 40%, transparent);
    }
  }

  .bg-black\\/65 {
    background-color: #000000a6;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-black\\/65 {
      background-color: color-mix(in oklab, var(--color-black) 65%, transparent);
    }
  }

  .bg-black\\/75 {
    background-color: #000000bf;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-black\\/75 {
      background-color: color-mix(in oklab, var(--color-black) 75%, transparent);
    }
  }

  .bg-white {
    background-color: var(--color-white);
  }

  .bg-white\\/10 {
    background-color: #ffffff1a;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/10 {
      background-color: color-mix(in oklab, var(--color-white) 10%, transparent);
    }
  }

  .bg-white\\/20 {
    background-color: #fff3;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/20 {
      background-color: color-mix(in oklab, var(--color-white) 20%, transparent);
    }
  }

  .bg-white\\/30 {
    background-color: #ffffff4d;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/30 {
      background-color: color-mix(in oklab, var(--color-white) 30%, transparent);
    }
  }

  .bg-white\\/50 {
    background-color: #ffffff80;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/50 {
      background-color: color-mix(in oklab, var(--color-white) 50%, transparent);
    }
  }

  .bg-white\\/60 {
    background-color: #fff9;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/60 {
      background-color: color-mix(in oklab, var(--color-white) 60%, transparent);
    }
  }

  .bg-white\\/\\[\\.06\\] {
    background-color: #ffffff0f;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/\\[\\.06\\] {
      background-color: color-mix(in oklab, var(--color-white) 6%, transparent);
    }
  }

  .bg-white\\/\\[\\.07\\] {
    background-color: #ffffff12;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/\\[\\.07\\] {
      background-color: color-mix(in oklab, var(--color-white) 7.0%, transparent);
    }
  }

  .bg-white\\/\\[\\.035\\] {
    background-color: #ffffff09;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .bg-white\\/\\[\\.035\\] {
      background-color: color-mix(in oklab, var(--color-white) 3.5%, transparent);
    }
  }

  .bg-gradient-to-br {
    --tw-gradient-position: to bottom right in oklab;
    background-image: linear-gradient(var(--tw-gradient-stops));
  }

  .from-\\[\\#4a5a70\\] {
    --tw-gradient-from: #4a5a70;
    --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
  }

  .to-\\[\\#2b2f3a\\] {
    --tw-gradient-to: #2b2f3a;
    --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
  }

  .bg-cover {
    background-size: cover;
  }

  .bg-\\[center_35\\%\\] {
    background-position: 50% 35%;
  }

  .p-2 {
    padding: calc(var(--spacing) * 2);
  }

  .p-8 {
    padding: calc(var(--spacing) * 8);
  }

  .px-1 {
    padding-inline: var(--spacing);
  }

  .px-1\\.5 {
    padding-inline: calc(var(--spacing) * 1.5);
  }

  .px-3\\.5 {
    padding-inline: calc(var(--spacing) * 3.5);
  }

  .px-4 {
    padding-inline: calc(var(--spacing) * 4);
  }

  .px-6 {
    padding-inline: calc(var(--spacing) * 6);
  }

  .px-\\[4px\\] {
    padding-inline: 4px;
  }

  .py-1 {
    padding-block: var(--spacing);
  }

  .py-\\[3px\\] {
    padding-block: 3px;
  }

  .pt-4 {
    padding-top: calc(var(--spacing) * 4);
  }

  .pb-2 {
    padding-bottom: calc(var(--spacing) * 2);
  }

  .pl-3 {
    padding-left: calc(var(--spacing) * 3);
  }

  .font-mono {
    font-family: var(--font-mono);
  }

  .font-sans {
    font-family: var(--font-sans);
  }

  .text-\\[7\\.5px\\] {
    font-size: 7.5px;
  }

  .text-\\[8px\\] {
    font-size: 8px;
  }

  .text-\\[10\\.5px\\] {
    font-size: 10.5px;
  }

  .text-\\[10px\\] {
    font-size: 10px;
  }

  .text-\\[11px\\] {
    font-size: 11px;
  }

  .text-\\[12\\.5px\\] {
    font-size: 12.5px;
  }

  .text-\\[12px\\] {
    font-size: 12px;
  }

  .text-\\[13px\\] {
    font-size: 13px;
  }

  .leading-\\[1\\.55\\] {
    --tw-leading: 1.55;
    line-height: 1.55;
  }

  .leading-\\[14px\\] {
    --tw-leading: 14px;
    line-height: 14px;
  }

  .leading-\\[15px\\] {
    --tw-leading: 15px;
    line-height: 15px;
  }

  .leading-none {
    --tw-leading: 1;
    line-height: 1;
  }

  .font-bold {
    --tw-font-weight: var(--font-weight-bold);
    font-weight: var(--font-weight-bold);
  }

  .font-medium {
    --tw-font-weight: var(--font-weight-medium);
    font-weight: var(--font-weight-medium);
  }

  .font-semibold {
    --tw-font-weight: var(--font-weight-semibold);
    font-weight: var(--font-weight-semibold);
  }

  .tracking-wide {
    --tw-tracking: var(--tracking-wide);
    letter-spacing: var(--tracking-wide);
  }

  .whitespace-nowrap {
    white-space: nowrap;
  }

  .text-\\[var\\(--accent\\)\\] {
    color: var(--accent);
  }

  .text-\\[var\\(--on-accent\\)\\] {
    color: var(--on-accent);
  }

  .text-\\[var\\(--text\\)\\] {
    color: var(--text);
  }

  .text-\\[var\\(--text-faint\\)\\] {
    color: var(--text-faint);
  }

  .text-\\[var\\(--text-muted\\)\\] {
    color: var(--text-muted);
  }

  .text-white {
    color: var(--color-white);
  }

  .text-white\\/55 {
    color: #ffffff8c;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .text-white\\/55 {
      color: color-mix(in oklab, var(--color-white) 55%, transparent);
    }
  }

  .text-white\\/60 {
    color: #fff9;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .text-white\\/60 {
      color: color-mix(in oklab, var(--color-white) 60%, transparent);
    }
  }

  .text-white\\/80 {
    color: #fffc;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .text-white\\/80 {
      color: color-mix(in oklab, var(--color-white) 80%, transparent);
    }
  }

  .text-white\\/90 {
    color: #ffffffe6;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .text-white\\/90 {
      color: color-mix(in oklab, var(--color-white) 90%, transparent);
    }
  }

  .uppercase {
    text-transform: uppercase;
  }

  .tabular-nums {
    --tw-numeric-spacing: tabular-nums;
    font-variant-numeric: var(--tw-ordinal, ) var(--tw-slashed-zero, ) var(--tw-numeric-figure, ) var(--tw-numeric-spacing, ) var(--tw-numeric-fraction, );
  }

  .opacity-0 {
    opacity: 0;
  }

  .opacity-70 {
    opacity: .7;
  }

  .opacity-90 {
    opacity: .9;
  }

  .opacity-100 {
    opacity: 1;
  }

  .shadow {
    --tw-shadow: 0 1px 3px 0 var(--tw-shadow-color, #0000001a), 0 1px 2px -1px var(--tw-shadow-color, #0000001a);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_0_0_1px_rgb\\(0_0_0\\/\\.35\\)\\,0_0_8px_rgb\\(255_255_255\\/\\.35\\)\\] {
    --tw-shadow: 0 0 0 1px var(--tw-shadow-color, #00000059), 0 0 8px var(--tw-shadow-color, #ffffff59);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_0_0_2px_var\\(--bg-viewer\\)\\,0_0_0_3\\.5px_var\\(--accent\\)\\] {
    --tw-shadow: 0 0 0 2px var(--tw-shadow-color, var(--bg-viewer)), 0 0 0 3.5px var(--tw-shadow-color, var(--accent));
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_0_6px_white\\] {
    --tw-shadow: 0 0 6px var(--tw-shadow-color, white);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_1px_0_var\\(--border-strong\\)\\] {
    --tw-shadow: 0 1px 0 var(--tw-shadow-color, var(--border-strong));
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_4px_14px_rgb\\(0_0_0\\/\\.3\\)\\] {
    --tw-shadow: 0 4px 14px var(--tw-shadow-color, #0000004d);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[0_8px_24px_rgb\\(0_0_0\\/\\.35\\)\\] {
    --tw-shadow: 0 8px 24px var(--tw-shadow-color, #00000059);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[inset_-1px_0_0_rgb\\(0_0_0\\/\\.4\\)\\] {
    --tw-shadow: inset -1px 0 0 var(--tw-shadow-color, #0006);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[inset_0_0_0_1\\.5px_var\\(--accent\\)\\,0_0_12px_color-mix\\(in_srgb\\,var\\(--accent\\)_55\\%\\,transparent\\)\\] {
    --tw-shadow: inset 0 0 0 1.5px var(--tw-shadow-color, var(--accent)), 0 0 12px var(--tw-shadow-color, var(--accent));
  }

  @supports (color: color-mix(in lab, red, red)) {
    .shadow-\\[inset_0_0_0_1\\.5px_var\\(--accent\\)\\,0_0_12px_color-mix\\(in_srgb\\,var\\(--accent\\)_55\\%\\,transparent\\)\\] {
      --tw-shadow: inset 0 0 0 1.5px var(--tw-shadow-color, var(--accent)), 0 0 12px var(--tw-shadow-color, color-mix(in srgb,var(--accent) 55%,transparent));
    }
  }

  .shadow-\\[inset_0_0_0_1\\.5px_var\\(--accent\\)\\,0_0_12px_color-mix\\(in_srgb\\,var\\(--accent\\)_55\\%\\,transparent\\)\\] {
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[inset_0_0_0_1px_color-mix\\(in_srgb\\,var\\(--accent\\)_60\\%\\,transparent\\)\\] {
    --tw-shadow: inset 0 0 0 1px var(--tw-shadow-color, var(--accent));
  }

  @supports (color: color-mix(in lab, red, red)) {
    .shadow-\\[inset_0_0_0_1px_color-mix\\(in_srgb\\,var\\(--accent\\)_60\\%\\,transparent\\)\\] {
      --tw-shadow: inset 0 0 0 1px var(--tw-shadow-color, color-mix(in srgb,var(--accent) 60%,transparent));
    }
  }

  .shadow-\\[inset_0_0_0_1px_color-mix\\(in_srgb\\,var\\(--accent\\)_60\\%\\,transparent\\)\\] {
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[inset_0_0_0_1px_rgb\\(255_255_255\\/\\.08\\)\\] {
    --tw-shadow: inset 0 0 0 1px var(--tw-shadow-color, #ffffff14);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .shadow-\\[inset_0_0_0_1px_var\\(--accent\\)\\] {
    --tw-shadow: inset 0 0 0 1px var(--tw-shadow-color, var(--accent));
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .ring, .ring-1 {
    --tw-ring-shadow: var(--tw-ring-inset, ) 0 0 0 calc(1px + var(--tw-ring-offset-width)) var(--tw-ring-color, currentcolor);
    box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
  }

  .ring-\\[var\\(--border-strong\\)\\] {
    --tw-ring-color: var(--border-strong);
  }

  .ring-white\\/10 {
    --tw-ring-color: #ffffff1a;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .ring-white\\/10 {
      --tw-ring-color: color-mix(in oklab, var(--color-white) 10%, transparent);
    }
  }

  .ring-white\\/\\[\\.06\\] {
    --tw-ring-color: #ffffff0f;
  }

  @supports (color: color-mix(in lab, red, red)) {
    .ring-white\\/\\[\\.06\\] {
      --tw-ring-color: color-mix(in oklab, var(--color-white) 6%, transparent);
    }
  }

  .backdrop-blur {
    --tw-backdrop-blur: blur(8px);
    -webkit-backdrop-filter: var(--tw-backdrop-blur, ) var(--tw-backdrop-brightness, ) var(--tw-backdrop-contrast, ) var(--tw-backdrop-grayscale, ) var(--tw-backdrop-hue-rotate, ) var(--tw-backdrop-invert, ) var(--tw-backdrop-opacity, ) var(--tw-backdrop-saturate, ) var(--tw-backdrop-sepia, );
    backdrop-filter: var(--tw-backdrop-blur, ) var(--tw-backdrop-brightness, ) var(--tw-backdrop-contrast, ) var(--tw-backdrop-grayscale, ) var(--tw-backdrop-hue-rotate, ) var(--tw-backdrop-invert, ) var(--tw-backdrop-opacity, ) var(--tw-backdrop-saturate, ) var(--tw-backdrop-sepia, );
  }

  .backdrop-blur-xl {
    --tw-backdrop-blur: blur(var(--blur-xl));
    -webkit-backdrop-filter: var(--tw-backdrop-blur, ) var(--tw-backdrop-brightness, ) var(--tw-backdrop-contrast, ) var(--tw-backdrop-grayscale, ) var(--tw-backdrop-hue-rotate, ) var(--tw-backdrop-invert, ) var(--tw-backdrop-opacity, ) var(--tw-backdrop-saturate, ) var(--tw-backdrop-sepia, );
    backdrop-filter: var(--tw-backdrop-blur, ) var(--tw-backdrop-brightness, ) var(--tw-backdrop-contrast, ) var(--tw-backdrop-grayscale, ) var(--tw-backdrop-hue-rotate, ) var(--tw-backdrop-invert, ) var(--tw-backdrop-opacity, ) var(--tw-backdrop-saturate, ) var(--tw-backdrop-sepia, );
  }

  .transition {
    transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to, opacity, box-shadow, transform, translate, scale, rotate, filter, -webkit-backdrop-filter, backdrop-filter, display, content-visibility, overlay, pointer-events;
    transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
    transition-duration: var(--tw-duration, var(--default-transition-duration));
  }

  .transition-\\[box-shadow\\,background-color\\] {
    transition-property: box-shadow, background-color;
    transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
    transition-duration: var(--tw-duration, var(--default-transition-duration));
  }

  .transition-colors {
    transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to;
    transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
    transition-duration: var(--tw-duration, var(--default-transition-duration));
  }

  .transition-opacity {
    transition-property: opacity;
    transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
    transition-duration: var(--tw-duration, var(--default-transition-duration));
  }

  .duration-150 {
    --tw-duration: .15s;
    transition-duration: .15s;
  }

  .select-none {
    -webkit-user-select: none;
    user-select: none;
  }

  .\\[clip-path\\:inset\\(0_round_8px\\)\\] {
    clip-path: inset(0 round 8px);
  }

  .ring-inset {
    --tw-ring-inset: inset;
  }

  @media (hover: hover) {
    .group-hover\\/n\\:grid:is(:where(.group\\/n):hover *) {
      display: grid;
    }

    .hover\\:scale-\\[1\\.08\\]:hover {
      scale: 1.08;
    }

    .hover\\:bg-\\[var\\(--err\\)\\]:hover {
      background-color: var(--err);
    }

    .hover\\:text-white:hover {
      color: var(--color-white);
    }

    .hover\\:opacity-100:hover {
      opacity: 1;
    }

    .hover\\:brightness-110:hover {
      --tw-brightness: brightness(110%);
      filter: var(--tw-blur, ) var(--tw-brightness, ) var(--tw-contrast, ) var(--tw-grayscale, ) var(--tw-hue-rotate, ) var(--tw-invert, ) var(--tw-saturate, ) var(--tw-sepia, ) var(--tw-drop-shadow, );
    }
  }

  .\\[\\&\\>\\*\\]\\:pointer-events-none > * {
    pointer-events: none;
  }

  .\\[\\&\\>\\*\\]\\:opacity-35 > * {
    opacity: .35;
  }

  .\\[\\&\\>\\*\\]\\:select-none > * {
    -webkit-user-select: none;
    user-select: none;
  }
}

@property --tw-translate-x {
  syntax: "*";
  inherits: false;
  initial-value: 0;
}

@property --tw-translate-y {
  syntax: "*";
  inherits: false;
  initial-value: 0;
}

@property --tw-translate-z {
  syntax: "*";
  inherits: false;
  initial-value: 0;
}

@property --tw-scale-x {
  syntax: "*";
  inherits: false;
  initial-value: 1;
}

@property --tw-scale-y {
  syntax: "*";
  inherits: false;
  initial-value: 1;
}

@property --tw-scale-z {
  syntax: "*";
  inherits: false;
  initial-value: 1;
}

@property --tw-border-style {
  syntax: "*";
  inherits: false;
  initial-value: solid;
}

@property --tw-gradient-position {
  syntax: "*";
  inherits: false
}

@property --tw-gradient-from {
  syntax: "<color>";
  inherits: false;
  initial-value: #0000;
}

@property --tw-gradient-via {
  syntax: "<color>";
  inherits: false;
  initial-value: #0000;
}

@property --tw-gradient-to {
  syntax: "<color>";
  inherits: false;
  initial-value: #0000;
}

@property --tw-gradient-stops {
  syntax: "*";
  inherits: false
}

@property --tw-gradient-via-stops {
  syntax: "*";
  inherits: false
}

@property --tw-gradient-from-position {
  syntax: "<length-percentage>";
  inherits: false;
  initial-value: 0%;
}

@property --tw-gradient-via-position {
  syntax: "<length-percentage>";
  inherits: false;
  initial-value: 50%;
}

@property --tw-gradient-to-position {
  syntax: "<length-percentage>";
  inherits: false;
  initial-value: 100%;
}

@property --tw-leading {
  syntax: "*";
  inherits: false
}

@property --tw-font-weight {
  syntax: "*";
  inherits: false
}

@property --tw-tracking {
  syntax: "*";
  inherits: false
}

@property --tw-ordinal {
  syntax: "*";
  inherits: false
}

@property --tw-slashed-zero {
  syntax: "*";
  inherits: false
}

@property --tw-numeric-figure {
  syntax: "*";
  inherits: false
}

@property --tw-numeric-spacing {
  syntax: "*";
  inherits: false
}

@property --tw-numeric-fraction {
  syntax: "*";
  inherits: false
}

@property --tw-shadow {
  syntax: "*";
  inherits: false;
  initial-value: 0 0 #0000;
}

@property --tw-shadow-color {
  syntax: "*";
  inherits: false
}

@property --tw-shadow-alpha {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 100%;
}

@property --tw-inset-shadow {
  syntax: "*";
  inherits: false;
  initial-value: 0 0 #0000;
}

@property --tw-inset-shadow-color {
  syntax: "*";
  inherits: false
}

@property --tw-inset-shadow-alpha {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 100%;
}

@property --tw-ring-color {
  syntax: "*";
  inherits: false
}

@property --tw-ring-shadow {
  syntax: "*";
  inherits: false;
  initial-value: 0 0 #0000;
}

@property --tw-inset-ring-color {
  syntax: "*";
  inherits: false
}

@property --tw-inset-ring-shadow {
  syntax: "*";
  inherits: false;
  initial-value: 0 0 #0000;
}

@property --tw-ring-inset {
  syntax: "*";
  inherits: false
}

@property --tw-ring-offset-width {
  syntax: "<length>";
  inherits: false;
  initial-value: 0;
}

@property --tw-ring-offset-color {
  syntax: "*";
  inherits: false;
  initial-value: #fff;
}

@property --tw-ring-offset-shadow {
  syntax: "*";
  inherits: false;
  initial-value: 0 0 #0000;
}

@property --tw-backdrop-blur {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-brightness {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-contrast {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-grayscale {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-hue-rotate {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-invert {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-opacity {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-saturate {
  syntax: "*";
  inherits: false
}

@property --tw-backdrop-sepia {
  syntax: "*";
  inherits: false
}

@property --tw-duration {
  syntax: "*";
  inherits: false
}

@property --tw-blur {
  syntax: "*";
  inherits: false
}

@property --tw-brightness {
  syntax: "*";
  inherits: false
}

@property --tw-contrast {
  syntax: "*";
  inherits: false
}

@property --tw-grayscale {
  syntax: "*";
  inherits: false
}

@property --tw-hue-rotate {
  syntax: "*";
  inherits: false
}

@property --tw-invert {
  syntax: "*";
  inherits: false
}

@property --tw-opacity {
  syntax: "*";
  inherits: false
}

@property --tw-saturate {
  syntax: "*";
  inherits: false
}

@property --tw-sepia {
  syntax: "*";
  inherits: false
}

@property --tw-drop-shadow {
  syntax: "*";
  inherits: false
}

@property --tw-drop-shadow-color {
  syntax: "*";
  inherits: false
}

@property --tw-drop-shadow-alpha {
  syntax: "<percentage>";
  inherits: false;
  initial-value: 100%;
}

@property --tw-drop-shadow-size {
  syntax: "*";
  inherits: false
}

@keyframes ping {
  75%, 100% {
    opacity: 0;
    transform: scale(2);
  }
}
`;
const copied$4 = "Copied. Paste it to your agent";
const remove$4 = "Remove";
const teachBox$4 = "Drag to circle what to change";
const speed$4 = "Playback speed";
const play$4 = "Play";
const pause$4 = "Pause";
const notRead$4 = "film.html can't be read right now.";
const kPlay$4 = "Play / pause";
const kStep$4 = "Back / forward 5 s";
const kFrame$4 = "Back / forward 1 frame";
const kMoment$4 = "Point at this moment";
const kSpeed$4 = "Change the speed";
const go$4 = "Go to";
const hintRange$4 = "Drag for a stretch";
const hintZoom$4 = "Scroll to zoom";
const kZoom$4 = "Zoom the bar in / out";
const kWhole$4 = "Show the whole film";
const gWatch$4 = "Watch";
const gPoint$4 = "Point";
const kCancel$4 = "Drop the stretch being picked / close";
const hintMoment$4 = "Click for this moment";
const keysTitle$4 = "Keys";
const watchTitle$4 = "Watch";
const watchText$4 = "Click the picture or press Space to play. Drag along the strip to preview. Scroll or pinch over it to zoom in, swipe sideways to move along; scroll back, or press 0, for the whole film.";
const timeTitle$4 = "Point at a time";
const timeText$4 = "With the pointer on the strip, the marks row shows above it: click it for this moment, drag it for a stretch, the picture following.";
const pictureTitle$4 = "Point at the picture";
const pictureText$4 = "Drag on the picture to circle what to change.";
const sayTitle$4 = "Say what to change";
const sayText$4 = "Each goes into the chat with its number; then just say what you want.";
const laneEmpty$4 = "Click here for this moment, drag for a stretch";
const mute$4 = "Mute";
const unmute$4 = "Unmute";
const kFull$4 = "Full screen";
const exitFull$4 = "Exit full screen";
const speedNormal$4 = "Normal";
const __vite_glob_0_0 = {
  copied: copied$4,
  remove: remove$4,
  teachBox: teachBox$4,
  speed: speed$4,
  play: play$4,
  pause: pause$4,
  notRead: notRead$4,
  kPlay: kPlay$4,
  kStep: kStep$4,
  kFrame: kFrame$4,
  kMoment: kMoment$4,
  kSpeed: kSpeed$4,
  go: go$4,
  hintRange: hintRange$4,
  hintZoom: hintZoom$4,
  kZoom: kZoom$4,
  kWhole: kWhole$4,
  gWatch: gWatch$4,
  gPoint: gPoint$4,
  kCancel: kCancel$4,
  hintMoment: hintMoment$4,
  keysTitle: keysTitle$4,
  watchTitle: watchTitle$4,
  watchText: watchText$4,
  timeTitle: timeTitle$4,
  timeText: timeText$4,
  pictureTitle: pictureTitle$4,
  pictureText: pictureText$4,
  sayTitle: sayTitle$4,
  sayText: sayText$4,
  laneEmpty: laneEmpty$4,
  mute: mute$4,
  unmute: unmute$4,
  kFull: kFull$4,
  exitFull: exitFull$4,
  speedNormal: speedNormal$4
};
const copied$3 = "Copiado. Pégalo a tu agente";
const remove$3 = "Quitar";
const teachBox$3 = "Arrastra para marcar qué cambiar";
const speed$3 = "Velocidad";
const play$3 = "Reproducir";
const pause$3 = "Pausa";
const notRead$3 = "Ahora no se puede leer film.html.";
const kPlay$3 = "Reproducir / pausa";
const kStep$3 = "Atrás / adelante 5 s";
const kFrame$3 = "Atrás / adelante 1 fotograma";
const kMoment$3 = "Señalar este momento";
const kSpeed$3 = "Cambiar la velocidad";
const go$3 = "Ir a";
const hintRange$3 = "Arrastra para un tramo";
const hintZoom$3 = "Desplaza para ampliar";
const kZoom$3 = "Ampliar / reducir la barra";
const kWhole$3 = "Ver toda la película";
const gWatch$3 = "Ver";
const gPoint$3 = "Señalar";
const kCancel$3 = "Dejar el tramo que eliges / cerrar";
const hintMoment$3 = "Clic para este momento";
const keysTitle$3 = "Teclas";
const watchTitle$3 = "Ver";
const watchText$3 = "Clic en la imagen o Espacio para reproducir. Arrastra por la tira para ver. Desplaza o pellizca sobre ella para ampliar, desliza de lado para moverte; desplaza al revés, o pulsa 0, para toda la película.";
const timeTitle$3 = "Señalar un tiempo";
const timeText$3 = "Con el puntero sobre la tira aparece encima la fila de marcas: un clic señala este momento, arrastrar elige un tramo, con la imagen siguiéndote.";
const pictureTitle$3 = "Señalar la imagen";
const pictureText$3 = "Arrastra sobre la imagen para marcar qué cambiar.";
const sayTitle$3 = "Di qué cambiar";
const sayText$3 = "Cada cosa entra en el chat con su número; luego di qué quieres.";
const laneEmpty$3 = "Clic aquí para este momento, arrastra para un tramo";
const mute$3 = "Silenciar";
const unmute$3 = "Activar sonido";
const kFull$3 = "Pantalla completa";
const exitFull$3 = "Salir de pantalla completa";
const speedNormal$3 = "Normal";
const __vite_glob_0_1 = {
  copied: copied$3,
  remove: remove$3,
  teachBox: teachBox$3,
  speed: speed$3,
  play: play$3,
  pause: pause$3,
  notRead: notRead$3,
  kPlay: kPlay$3,
  kStep: kStep$3,
  kFrame: kFrame$3,
  kMoment: kMoment$3,
  kSpeed: kSpeed$3,
  go: go$3,
  hintRange: hintRange$3,
  hintZoom: hintZoom$3,
  kZoom: kZoom$3,
  kWhole: kWhole$3,
  gWatch: gWatch$3,
  gPoint: gPoint$3,
  kCancel: kCancel$3,
  hintMoment: hintMoment$3,
  keysTitle: keysTitle$3,
  watchTitle: watchTitle$3,
  watchText: watchText$3,
  timeTitle: timeTitle$3,
  timeText: timeText$3,
  pictureTitle: pictureTitle$3,
  pictureText: pictureText$3,
  sayTitle: sayTitle$3,
  sayText: sayText$3,
  laneEmpty: laneEmpty$3,
  mute: mute$3,
  unmute: unmute$3,
  kFull: kFull$3,
  exitFull: exitFull$3,
  speedNormal: speedNormal$3
};
const copied$2 = "コピーしました。エージェントに貼り付けてください";
const remove$2 = "外す";
const teachBox$2 = "ドラッグで直したい所を囲む";
const speed$2 = "再生速度";
const play$2 = "再生";
const pause$2 = "一時停止";
const notRead$2 = "film.html を読み込めません。";
const kPlay$2 = "再生 / 一時停止";
const kStep$2 = "5 秒戻る / 進む";
const kFrame$2 = "1 フレーム戻る / 進む";
const kMoment$2 = "この瞬間を指す";
const kSpeed$2 = "速度を変える";
const go$2 = "移動";
const hintRange$2 = "ドラッグで範囲";
const hintZoom$2 = "スクロールで拡大";
const kZoom$2 = "バーを拡大 / 縮小";
const kWhole$2 = "全体を表示";
const gWatch$2 = "見る";
const gPoint$2 = "指す";
const kCancel$2 = "選んでいる範囲をやめる / 閉じる";
const hintMoment$2 = "クリックでこの瞬間";
const keysTitle$2 = "キー";
const watchTitle$2 = "見る";
const watchText$2 = "画面クリックかスペースで再生。サムネイルの帯をドラッグでプレビュー。帯の上でスクロールかピンチで拡大、横スワイプで移動。逆にスクロールするか 0 で全体に戻ります。";
const timeTitle$2 = "時間を指す";
const timeText$2 = "帯にポインタを置くと上にマーク欄が出ます。クリックでこの瞬間、ドラッグで範囲（画面がついてきます）。";
const pictureTitle$2 = "画面を指す";
const pictureText$2 = "画面をドラッグして、直したい所を囲みます。";
const sayTitle$2 = "どう直すか言う";
const sayText$2 = "指した所は番号つきでチャットに入ります。あとはどう直したいか言うだけ。";
const laneEmpty$2 = "ここをクリックでこの瞬間、ドラッグで範囲";
const mute$2 = "ミュート";
const unmute$2 = "ミュート解除";
const kFull$2 = "全画面";
const exitFull$2 = "全画面を終了";
const speedNormal$2 = "標準";
const __vite_glob_0_2 = {
  copied: copied$2,
  remove: remove$2,
  teachBox: teachBox$2,
  speed: speed$2,
  play: play$2,
  pause: pause$2,
  notRead: notRead$2,
  kPlay: kPlay$2,
  kStep: kStep$2,
  kFrame: kFrame$2,
  kMoment: kMoment$2,
  kSpeed: kSpeed$2,
  go: go$2,
  hintRange: hintRange$2,
  hintZoom: hintZoom$2,
  kZoom: kZoom$2,
  kWhole: kWhole$2,
  gWatch: gWatch$2,
  gPoint: gPoint$2,
  kCancel: kCancel$2,
  hintMoment: hintMoment$2,
  keysTitle: keysTitle$2,
  watchTitle: watchTitle$2,
  watchText: watchText$2,
  timeTitle: timeTitle$2,
  timeText: timeText$2,
  pictureTitle: pictureTitle$2,
  pictureText: pictureText$2,
  sayTitle: sayTitle$2,
  sayText: sayText$2,
  laneEmpty: laneEmpty$2,
  mute: mute$2,
  unmute: unmute$2,
  kFull: kFull$2,
  exitFull: exitFull$2,
  speedNormal: speedNormal$2
};
const copied$1 = "복사했습니다. 에이전트에게 붙여 넣으세요";
const remove$1 = "빼기";
const teachBox$1 = "드래그해서 고칠 곳을 표시";
const speed$1 = "재생 속도";
const play$1 = "재생";
const pause$1 = "일시정지";
const notRead$1 = "지금은 film.html을 읽을 수 없습니다.";
const kPlay$1 = "재생 / 일시정지";
const kStep$1 = "5초 뒤로 / 앞으로";
const kFrame$1 = "1프레임 뒤로 / 앞으로";
const kMoment$1 = "이 순간 가리키기";
const kSpeed$1 = "속도 바꾸기";
const go$1 = "이동";
const hintRange$1 = "드래그해서 구간";
const hintZoom$1 = "스크롤로 확대";
const kZoom$1 = "바 확대 / 축소";
const kWhole$1 = "전체 보기";
const gWatch$1 = "보기";
const gPoint$1 = "가리키기";
const kCancel$1 = "고르던 구간 취소 / 닫기";
const hintMoment$1 = "클릭해서 이 순간";
const keysTitle$1 = "단축키";
const watchTitle$1 = "보기";
const watchText$1 = "화면을 클릭하거나 스페이스로 재생. 썸네일 띠를 드래그해 미리보기. 띠 위에서 스크롤하거나 핀치해 확대, 옆으로 밀어 이동. 반대로 스크롤하거나 0 으로 전체로 돌아갑니다.";
const timeTitle$1 = "시간 가리키기";
const timeText$1 = "띠에 포인터를 두면 위에 표시 줄이 나타납니다. 클릭하면 이 순간, 드래그하면 구간(화면이 따라갑니다).";
const pictureTitle$1 = "화면 가리키기";
const pictureText$1 = "화면을 드래그해 고칠 곳을 표시합니다.";
const sayTitle$1 = "어떻게 고칠지 말하기";
const sayText$1 = "가리킨 것은 번호와 함께 대화에 들어갑니다. 어떻게 바꿀지 말하면 됩니다.";
const laneEmpty$1 = "여기를 클릭하면 이 순간, 드래그하면 구간";
const mute$1 = "음소거";
const unmute$1 = "음소거 해제";
const kFull$1 = "전체 화면";
const exitFull$1 = "전체 화면 종료";
const speedNormal$1 = "보통";
const __vite_glob_0_3 = {
  copied: copied$1,
  remove: remove$1,
  teachBox: teachBox$1,
  speed: speed$1,
  play: play$1,
  pause: pause$1,
  notRead: notRead$1,
  kPlay: kPlay$1,
  kStep: kStep$1,
  kFrame: kFrame$1,
  kMoment: kMoment$1,
  kSpeed: kSpeed$1,
  go: go$1,
  hintRange: hintRange$1,
  hintZoom: hintZoom$1,
  kZoom: kZoom$1,
  kWhole: kWhole$1,
  gWatch: gWatch$1,
  gPoint: gPoint$1,
  kCancel: kCancel$1,
  hintMoment: hintMoment$1,
  keysTitle: keysTitle$1,
  watchTitle: watchTitle$1,
  watchText: watchText$1,
  timeTitle: timeTitle$1,
  timeText: timeText$1,
  pictureTitle: pictureTitle$1,
  pictureText: pictureText$1,
  sayTitle: sayTitle$1,
  sayText: sayText$1,
  laneEmpty: laneEmpty$1,
  mute: mute$1,
  unmute: unmute$1,
  kFull: kFull$1,
  exitFull: exitFull$1,
  speedNormal: speedNormal$1
};
const copied = "已复制，贴给你的 agent";
const remove = "去掉";
const teachBox = "拖动，圈出要改的地方";
const speed = "播放速度";
const play = "播放";
const pause = "暂停";
const notRead = "现在读不了 film.html。";
const kPlay = "播放 / 暂停";
const kStep = "后退 / 前进 5 秒";
const kFrame = "后退 / 前进 1 帧";
const kMoment = "指这一刻";
const kSpeed = "换播放速度";
const go = "跳到";
const hintRange = "拖动选一段";
const hintZoom = "滚动放大";
const kZoom = "放大 / 缩小播放条";
const kWhole = "看整部片";
const gWatch = "看片";
const gPoint = "指";
const kCancel = "放弃正在选的一段 / 关掉";
const hintMoment = "点一下指这一刻";
const keysTitle = "快捷键";
const watchTitle = "看片";
const watchText = "点画面或按空格播放。拖动缩略图条预览。在条上滚动或捏合放大，左右滑动沿片子移动；往回滚动或按 0 回到全片。";
const timeTitle = "指时间";
const timeText = "鼠标移到缩略图条上，上方会出现标记栏：点一下，指这一刻；拖动，选一段，画面跟着走。";
const pictureTitle = "指画面";
const pictureText = "在画面上拖动，圈出要改的东西。";
const sayTitle = "说要怎么改";
const sayText = "指出的都带编号进了对话，接着说要怎么改就行。";
const laneEmpty = "在这一栏点一下指这一刻，拖动选一段";
const mute = "静音";
const unmute = "取消静音";
const kFull = "全屏";
const exitFull = "退出全屏";
const speedNormal = "正常";
const __vite_glob_0_4 = {
  copied,
  remove,
  teachBox,
  speed,
  play,
  pause,
  notRead,
  kPlay,
  kStep,
  kFrame,
  kMoment,
  kSpeed,
  go,
  hintRange,
  hintZoom,
  kZoom,
  kWhole,
  gWatch,
  gPoint,
  kCancel,
  hintMoment,
  keysTitle,
  watchTitle,
  watchText,
  timeTitle,
  timeText,
  pictureTitle,
  pictureText,
  sayTitle,
  sayText,
  laneEmpty,
  mute,
  unmute,
  kFull,
  exitFull,
  speedNormal
};
const secondsOf = (stamp) => {
  const parts = stamp.trim().split(":").map(Number);
  return parts.reduce((s, p) => s * 60 + p, 0);
};
function cuesOf(text) {
  const out = [];
  for (const block of text.replace(/\r/g, "").split(/\n\n+/)) {
    const lines = block.split("\n");
    const at = lines.findIndex((l) => l.includes("-->"));
    if (at < 0) continue;
    const [a, b] = lines[at].split("-->");
    const start = secondsOf(a), end = secondsOf((b ?? "").trim().split(/\s+/)[0] ?? "");
    let words = lines.slice(at + 1).join(" ");
    for (let was = ""; was !== words; ) {
      was = words;
      words = words.replace(/<[^>]*>/g, "");
    }
    words = words.trim();
    if (!words || !(end > start)) continue;
    out.push({ start, end, text: words, index: out.length + 1 });
  }
  return out;
}
const round = (t) => Math.round(t * 100) / 100;
function linkOf(ref) {
  switch (ref.kind) {
    case "clip":
      return ref.id ? `film.html#${ref.id}` : `film.html#t=${round(ref.start)},${round(ref.end)}`;
    case "time":
      return `film.html#t=${round(ref.time)}`;
    case "region":
      return `film.html#t=${round(ref.time)}&xywh=${[ref.box.x, ref.box.y, ref.box.w, ref.box.h].map(Math.round).join(",")}`;
    case "range":
      return `film.html#t=${round(ref.start)},${round(ref.end)}`;
    case "subtitle":
      return `film.html#t=${round(ref.start)},${round(ref.end)} "${ref.text}"`;
    default:
      return "film.html";
  }
}
function timeLabel(t, decimals = 0) {
  const unit = 10 ** decimals;
  const all = Math.floor(Math.max(0, t) * unit + 1e-6);
  const s = Math.floor(all / unit);
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  const two = (n) => String(n).padStart(2, "0");
  return `${h ? `${h}:${two(m)}:${two(r)}` : `${m}:${two(r)}`}${decimals ? `.${String(all % unit).padStart(decimals, "0")}` : ""}`;
}
function timeOf(ref) {
  switch (ref.kind) {
    case "time":
    case "region":
      return ref.time;
    case "range":
    case "clip":
    case "subtitle":
      return ref.start;
    default:
      return null;
  }
}
function sameRef(a, b) {
  const near = (x, y) => Math.abs(x - y) < 0.01;
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "time":
      return b.kind === "time" && near(a.time, b.time);
    case "range":
      return b.kind === "range" && near(a.start, b.start) && near(a.end, b.end);
    case "region":
      return b.kind === "region" && near(a.time, b.time) && ["x", "y", "w", "h"].every((key) => Math.abs(a.box[key] - b.box[key]) < 1);
    default:
      return false;
  }
}
function clock(initial = 0) {
  let value = initial;
  const listeners = /* @__PURE__ */ new Set();
  return {
    get: () => value,
    set: (next) => {
      if (next === value) return;
      value = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
function fitted(view, duration) {
  const span = Math.max(0, Math.min(view.span, duration));
  return { from: Math.max(0, Math.min(view.from, duration - span)), span };
}
function zoomed(view, at, factor, duration, least) {
  if (!(view.span > 0)) return fitted(view, duration);
  const span = Math.max(Math.min(least, duration), Math.min(duration, view.span * factor));
  return fitted({ from: at - (at - view.from) * (span / view.span), span }, duration);
}
function tileStep(span, width, tile, frame) {
  if (!(span > 0) || !(width > 0)) return 0;
  const want = tile / width * span;
  return frame * Math.SQRT2 ** Math.max(0, Math.ceil(2 * Math.log2(want / frame) - 1e-9));
}
function tickStep(span, width, px = 64) {
  const steps = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];
  if (!(span > 0) || !(width > 0)) return steps[steps.length - 1];
  return steps.find((s) => s / span * width >= px) ?? steps[steps.length - 1];
}
const toKebabCase = (string) => string.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const mergeClasses = (...classes) => classes.filter((className, index, array) => {
  return Boolean(className) && className.trim() !== "" && array.indexOf(className) === index;
}).join(" ").trim();
var defaultAttributes = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round"
};
const Icon = forwardRef(
  ({
    color = "currentColor",
    size = 24,
    strokeWidth = 2,
    absoluteStrokeWidth,
    className = "",
    children,
    iconNode,
    ...rest
  }, ref) => {
    return createElement(
      "svg",
      {
        ref,
        ...defaultAttributes,
        width: size,
        height: size,
        stroke: color,
        strokeWidth: absoluteStrokeWidth ? Number(strokeWidth) * 24 / Number(size) : strokeWidth,
        className: mergeClasses("lucide", className),
        ...rest
      },
      [
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...Array.isArray(children) ? children : [children]
      ]
    );
  }
);
const createLucideIcon = (iconName, iconNode) => {
  const Component = forwardRef(
    ({ className, ...props }, ref) => createElement(Icon, {
      ref,
      iconNode,
      className: mergeClasses(`lucide-${toKebabCase(iconName)}`, className),
      ...props
    })
  );
  Component.displayName = `${iconName}`;
  return Component;
};
const Check = createLucideIcon("Check", [["path", { d: "M20 6 9 17l-5-5", key: "1gmf2c" }]]);
const Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);
const SquareDashed = createLucideIcon("SquareDashed", [
  ["path", { d: "M5 3a2 2 0 0 0-2 2", key: "y57alp" }],
  ["path", { d: "M19 3a2 2 0 0 1 2 2", key: "18rm91" }],
  ["path", { d: "M21 19a2 2 0 0 1-2 2", key: "1j7049" }],
  ["path", { d: "M5 21a2 2 0 0 1-2-2", key: "sbafld" }],
  ["path", { d: "M9 3h1", key: "1yesri" }],
  ["path", { d: "M9 21h1", key: "15o7lz" }],
  ["path", { d: "M14 3h1", key: "1ec4yj" }],
  ["path", { d: "M14 21h1", key: "v9vybs" }],
  ["path", { d: "M3 9v1", key: "1r0deq" }],
  ["path", { d: "M21 9v1", key: "mxsmne" }],
  ["path", { d: "M3 14v1", key: "vnatye" }],
  ["path", { d: "M21 14v1", key: "169vum" }]
]);
const X = createLucideIcon("X", [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
]);
function useClock(source) {
  return React.useSyncExternalStore(source.subscribe, source.get, source.get);
}
const DRAG_PX = 4;
const LANE_H = 22;
const BADGE = 18;
const STRIP_H = 36;
const FRAME = 1 / 30;
const LEAST_S = 1;
const Scrubber = React.forwardRef(function Scrubber2({ duration, clock: clock2, aspect, frameAt, marks, words, onSeek, onMoment, onRange, onGo, onRemove, stateOf, onHoverMark, onView }, handle) {
  const wrap = React.useRef(null);
  const strip = React.useRef(null);
  const width = useWidth(strip);
  const [shown, setShown] = React.useState(null);
  const v = shown && duration ? fitted(shown, duration) : { from: 0, span: duration };
  const close = duration > 0 && v.span < duration - 1e-3;
  const live = React.useRef({ v, duration });
  live.current = { v, duration };
  const show = React.useCallback((next) => {
    const d = live.current.duration;
    setShown(!next || next.span >= d - 1e-3 ? null : fitted(next, d));
  }, []);
  const zoomAt = React.useCallback((at, factor) => {
    const { v: v2, duration: duration2 } = live.current;
    if (duration2) show(zoomed(v2, at, factor, duration2, LEAST_S));
  }, [show]);
  React.useImperativeHandle(handle, () => ({
    zoomIn: () => zoomAt(clock2.get(), 0.5),
    zoomOut: () => zoomAt(clock2.get(), 2),
    whole: () => show(null)
  }), [zoomAt, show, clock2]);
  React.useEffect(() => {
    onView(v);
  }, [v.from, v.span, onView]);
  const [inside, setInside] = React.useState(false);
  const [hover, setHover] = React.useState(null);
  const [span, setSpan] = React.useState(null);
  const press = React.useRef(null);
  const [held, setHeld] = React.useState(false);
  const x = (t) => v.span ? (t - v.from) / v.span * width : 0;
  const left = (t) => `${v.span ? (t - v.from) / v.span * 100 : 0}%`;
  const across = (a, b) => `${v.span ? Math.max(0, Math.min(b, v.from + v.span) - Math.max(a, v.from)) / v.span * 100 : 0}%`;
  const seen = (a, b = a) => b >= v.from && a <= v.from + v.span;
  const timeAt = (clientX) => {
    const r = strip.current.getBoundingClientRect();
    return v.from + Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * v.span;
  };
  const xAt = (clientX) => clientX - strip.current.getBoundingClientRect().left;
  const rows = inside || held || Boolean(span);
  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const wheel = (e) => {
      const { v: v2, duration: duration2 } = live.current;
      if (!duration2 || !strip.current) return;
      e.preventDefault();
      const line = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * line, dy = e.deltaY * line;
      const r = strip.current.getBoundingClientRect();
      if (e.shiftKey && !e.ctrlKey && !e.metaKey) {
        if (v2.span < duration2) show({ from: v2.from + (dy || dx) / r.width * v2.span, span: v2.span });
      } else if (e.ctrlKey || e.metaKey || Math.abs(dy) > Math.abs(dx)) {
        const at = v2.from + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v2.span;
        zoomAt(at, Math.exp(Math.max(-60, Math.min(60, dy)) * (e.ctrlKey ? 0.02 : 5e-3)));
      } else if (v2.span < duration2) show({ from: v2.from + dx / r.width * v2.span, span: v2.span });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoomAt, show]);
  React.useEffect(() => clock2.subscribe(() => {
    const { v: v2, duration: duration2 } = live.current;
    if (!duration2 || v2.span >= duration2 - 1e-3 || press.current) return;
    const t = clock2.get(), end = v2.from + v2.span;
    if (t >= v2.from && t <= end) return;
    show({ from: t > end && t - end < v2.span * 0.25 ? t - v2.span * 0.05 : t - v2.span / 2, span: v2.span });
  }), [clock2, show]);
  React.useEffect(() => {
    if (!span) return;
    const key = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      press.current = null;
      setSpan(null);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [span]);
  const tile = Math.max(24, Math.round(STRIP_H * (aspect || 16 / 9)));
  const step = tileStep(v.span, width, tile, FRAME);
  const wholeStep = tileStep(duration, width, tile, FRAME);
  const tiles = React.useMemo(() => {
    if (!step || !duration) return [];
    const out = [];
    const picture = (t, each) => frameAt(Math.min(t, duration - 1e-3), 160, each);
    for (let k = Math.floor(v.from / step); k * step < v.from + v.span; k++) {
      const mid = k * step + step / 2;
      out.push({ at: k * step, srcs: [picture(mid, step), picture((Math.floor(mid / wholeStep) + 0.5) * wholeStep, wholeStep)].filter((src) => Boolean(src)) });
    }
    return out;
  }, [step, wholeStep, v.from, v.span, duration, frameAt]);
  const tick = close ? tickStep(v.span, width) : 0;
  const ticks = tick ? Array.from({ length: Math.floor((v.from + v.span) / tick) - Math.ceil(v.from / tick) + 1 }, (_, i) => (Math.ceil(v.from / tick) + i) * tick) : [];
  const stripDown = (e) => {
    if (e.button !== 0 || !duration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { row: "strip", x: e.clientX, t: timeAt(e.clientX), moved: false };
    setHeld(true);
    onSeek(timeAt(e.clientX));
  };
  const stripMove = (e) => {
    const t = timeAt(e.clientX);
    setHover({ row: "strip", t, x: xAt(e.clientX) });
    if (press.current?.row !== "strip") return;
    const r = strip.current.getBoundingClientRect();
    const past = e.clientX < r.left ? e.clientX - r.left : e.clientX > r.right ? e.clientX - r.right : 0;
    if (past && close) show({ from: v.from + past / r.width * v.span * 0.25, span: v.span });
    onSeek(t);
  };
  const stripUp = () => {
    press.current = null;
    setHeld(false);
  };
  const laneDown = (e) => {
    if (e.button !== 0 || !duration) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { row: "lane", x: e.clientX, t: timeAt(e.clientX), moved: false };
  };
  const laneMove = (e) => {
    const t = timeAt(e.clientX);
    setHover({ row: "lane", t, x: xAt(e.clientX) });
    const p = press.current;
    if (p?.row !== "lane") return;
    if (!p.moved && Math.abs(e.clientX - p.x) < DRAG_PX) return;
    p.moved = true;
    setSpan({ a: p.t, b: t });
    onSeek(t);
  };
  const laneUp = () => {
    const p = press.current;
    press.current = null;
    if (p?.row !== "lane") return;
    if (p.moved) {
      if (span) onRange(Math.min(span.a, span.b), Math.max(span.a, span.b));
      setSpan(null);
      return;
    }
    onMoment(p.t);
  };
  const decimals = close ? v.span <= 4 ? 2 : 1 : 0;
  const hints = hover?.row === "lane" ? words.laneHints : words.barHints;
  const fade = `transition-opacity duration-150 ${rows ? "opacity-100" : "pointer-events-none opacity-0"}`;
  return /* @__PURE__ */ jsxs("div", { ref: wrap, className: "relative min-w-0", onPointerEnter: () => setInside(true), onPointerLeave: () => {
    setInside(false);
    setHover(null);
  }, children: [
    /* @__PURE__ */ jsxs(
      "div",
      {
        "data-lane": "",
        className: "relative cursor-crosshair touch-none select-none",
        style: { height: LANE_H },
        onPointerDown: laneDown,
        onPointerMove: laneMove,
        onPointerUp: laneUp,
        onPointerLeave: () => setHover(null),
        children: [
          /* @__PURE__ */ jsx("div", { className: `pointer-events-none absolute inset-0 overflow-hidden rounded-full ${fade} ${hover?.row === "lane" ? "bg-white/[.07]" : "bg-white/[.035]"}`, children: !marks.length && !span && words.lane ? /* @__PURE__ */ jsx("span", { className: "absolute inset-0 flex items-center pl-3 text-[11px] text-[var(--text-faint)]", children: words.lane }) : null }),
          /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0", children: [
            marks.map((m) => m.ref.kind === "range" && m.ref.end - m.ref.start < duration - 0.05 && seen(m.ref.start, m.ref.end) ? /* @__PURE__ */ jsx(
              "span",
              {
                className: `absolute rounded-full transition-colors ${stateOf(m.ref) ? "bg-[color-mix(in_srgb,var(--accent)_42%,transparent)] shadow-[inset_0_0_0_1.5px_var(--accent),0_0_12px_color-mix(in_srgb,var(--accent)_55%,transparent)]" : "bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_60%,transparent)]"}`,
                style: { top: (LANE_H - BADGE) / 2, height: BADGE, left: left(Math.max(m.ref.start, v.from)), width: `max(${BADGE}px, ${across(m.ref.start, m.ref.end)})` }
              },
              `r${m.n}`
            ) : null),
            span ? /* @__PURE__ */ jsx(
              "span",
              {
                className: "absolute rounded-full bg-[color-mix(in_srgb,var(--accent)_32%,transparent)] shadow-[inset_0_0_0_1px_var(--accent)]",
                style: { top: (LANE_H - BADGE) / 2, height: BADGE, left: left(Math.min(span.a, span.b)), width: `max(${BADGE}px, ${across(Math.min(span.a, span.b), Math.max(span.a, span.b))})` }
              }
            ) : null,
            hover?.row === "lane" && !span ? /* @__PURE__ */ jsx(
              "span",
              {
                className: "absolute grid -translate-x-1/2 place-items-center rounded-full border border-dashed border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-[var(--accent)]",
                style: { left: hover.x, top: (LANE_H - BADGE) / 2, width: BADGE, height: BADGE },
                children: /* @__PURE__ */ jsx(Plus, { size: 11, strokeWidth: 2.6 })
              }
            ) : null
          ] }),
          placeNumbers(marks, (m) => {
            const t = m.ref.kind === "range" ? Math.max(m.ref.start, v.from) : timeOf(m.ref);
            return t == null || !seen(t, m.ref.kind === "range" ? m.ref.end : t) ? null : x(t) + (m.ref.kind === "range" ? BADGE / 2 : 0);
          }).map(({ mark, x: x2 }) => /* @__PURE__ */ jsx("span", { className: "absolute z-10 -translate-x-1/2", style: { left: x2, top: (LANE_H - BADGE) / 2 }, children: /* @__PURE__ */ jsx(MarkNumber, { mark, state: stateOf(mark.ref), go: words.go, remove: words.remove, onGo: () => onGo(mark), onRemove: () => onRemove(mark.ref), onHover: (on) => onHoverMark(on ? mark.ref : null) }) }, mark.n))
        ]
      }
    ),
    /* @__PURE__ */ jsx(
      "div",
      {
        ref: strip,
        role: "slider",
        "aria-valuemin": 0,
        "aria-valuemax": Math.round(duration),
        "aria-label": "film",
        className: "relative mt-[4px] cursor-pointer touch-none select-none overflow-hidden rounded-[6px] bg-black/40",
        style: { height: STRIP_H },
        onPointerDown: stripDown,
        onPointerMove: stripMove,
        onPointerUp: stripUp,
        onPointerCancel: stripUp,
        onPointerLeave: () => setHover(null),
        children: /* @__PURE__ */ jsxs("div", { className: "pointer-events-none absolute inset-0", children: [
          tiles.map(({ at, srcs }) => /* @__PURE__ */ jsx(
            "span",
            {
              className: "absolute inset-y-0 bg-cover bg-[center_35%] shadow-[inset_-1px_0_0_rgb(0_0_0/.4)]",
              style: { left: x(at), width: step / v.span * width + 0.5, ...srcs.length ? { backgroundImage: [...new Set(srcs)].map((src) => `url("${src}")`).join(", ") } : {} }
            },
            at
          )),
          /* @__PURE__ */ jsx("span", { className: "absolute inset-0 rounded-[6px] shadow-[inset_0_0_0_1px_rgb(255_255_255/.08)]" }),
          ticks.map((t) => /* @__PURE__ */ jsx("span", { className: "absolute top-0 h-[5px] w-px bg-white/60", style: { left: x(t) } }, t)),
          marks.map((m) => m.ref.kind === "range" && m.ref.end - m.ref.start < duration - 0.05 && seen(m.ref.start, m.ref.end) ? /* @__PURE__ */ jsx("span", { className: `absolute inset-y-0 transition-colors ${stateOf(m.ref) ? "bg-[color-mix(in_srgb,var(--accent)_34%,transparent)]" : "bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]"}`, style: { left: left(Math.max(m.ref.start, v.from)), width: across(m.ref.start, m.ref.end) } }, `r${m.n}`) : null),
          span ? /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]", style: { left: left(Math.min(span.a, span.b)), width: across(Math.min(span.a, span.b), Math.max(span.a, span.b)) } }) : null,
          marks.map((m) => (m.ref.kind === "time" || m.ref.kind === "region") && seen(m.ref.time) ? /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 w-[1.5px] -translate-x-1/2 bg-[var(--accent)]", style: { left: left(m.ref.time) } }, `t${m.n}`) : null),
          hover && !press.current ? /* @__PURE__ */ jsx("span", { className: `absolute inset-y-0 w-px ${hover.row === "lane" ? "bg-[var(--accent)]" : "bg-white/50"}`, style: { left: hover.x } }) : null,
          duration > FRAME ? /* @__PURE__ */ jsx(Playhead, { clock: clock2, at: (t) => seen(t) ? left(t) : null }) : null
        ] })
      }
    ),
    hover && duration ? /* @__PURE__ */ jsx(
      "div",
      {
        className: "pointer-events-none absolute bottom-full z-40 mb-1.5 flex -translate-x-1/2 flex-col items-center",
        style: { left: Math.max(70, Math.min(hover.x, width - 70)) },
        children: /* @__PURE__ */ jsxs("span", { className: "flex flex-col items-center rounded-[6px] bg-black/75 px-1.5 py-[3px] text-white shadow-[0_4px_14px_rgb(0_0_0/.3)] backdrop-blur", children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono text-[11px] leading-[15px] tabular-nums", children: span ? `${timeLabel(Math.min(span.a, span.b), decimals)} – ${timeLabel(Math.max(span.a, span.b), decimals)}` : timeLabel(hover.t, decimals) }),
          !span && hints.length ? /* @__PURE__ */ jsx("span", { className: "whitespace-nowrap text-[10px] leading-[14px] text-white/55", children: hints.join(" · ") }) : null
        ] })
      }
    ) : null
  ] });
});
function useWidth(ref) {
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setWidth(el.clientWidth);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return width;
}
function placeNumbers(marks, xOf) {
  const GAP = BADGE + 4;
  const placed = marks.flatMap((mark) => {
    const x = xOf(mark);
    return x == null ? [] : [{ mark, x }];
  }).sort((a, b) => a.x - b.x || a.mark.n - b.mark.n);
  for (let i = 1; i < placed.length; i++) placed[i].x = Math.max(placed[i].x, placed[i - 1].x + GAP);
  return placed;
}
function Playhead({ clock: clock2, at }) {
  const left = at(useClock(clock2));
  return left == null ? null : /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 w-[2px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgb(0_0_0/.35),0_0_8px_rgb(255_255_255/.35)]", style: { left } });
}
function MarkNumber({ mark, state, go: go2, remove: remove2, onGo, onRemove, onHover }) {
  const stop = (e) => e.stopPropagation();
  const pin = mark.ref.kind !== "range";
  const shape = mark.ref.kind === "region" ? "rounded-[5px]" : "rounded-full";
  return /* @__PURE__ */ jsxs("span", { className: "group/n relative flex", onPointerEnter: () => onHover(true), onPointerLeave: () => onHover(false), children: [
    state === "flash" ? /* @__PURE__ */ jsx("span", { className: `pointer-events-none absolute inset-0 animate-ping bg-[var(--accent)] opacity-70 ${shape}`, style: { animationIterationCount: 2 } }) : null,
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": `${go2} ${mark.n}`,
        title: go2,
        onPointerDown: stop,
        onPointerUp: stop,
        onClick: (e) => {
          stop(e);
          onGo();
        },
        className: `relative grid cursor-pointer place-items-center bg-[var(--accent)] px-[4px] text-[10.5px] font-semibold leading-none tabular-nums text-[var(--on-accent)] transition hover:brightness-110 ${shape} ${state ? "scale-110 shadow-[0_0_0_2px_var(--bg-viewer),0_0_0_3.5px_var(--accent)]" : ""}`,
        style: { height: BADGE, minWidth: BADGE },
        children: mark.n
      }
    ),
    pin ? /* @__PURE__ */ jsx("span", { className: "pointer-events-none absolute left-1/2 top-full -mt-px h-0 w-0 -translate-x-1/2 border-x-[4px] border-t-[5px] border-x-transparent border-t-[var(--accent)]" }) : null,
    /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": `${remove2} ${mark.n}`,
        title: remove2,
        onPointerDown: stop,
        onPointerUp: stop,
        onClick: (e) => {
          stop(e);
          onRemove();
        },
        className: "absolute -right-[7px] -top-[7px] hidden h-[14px] w-[14px] cursor-pointer place-items-center rounded-full bg-[var(--bg-raised)] text-[var(--text)] shadow ring-1 ring-[var(--border-strong)] transition hover:bg-[var(--err)] hover:text-white group-hover/n:grid",
        children: /* @__PURE__ */ jsx(X, { size: 8, strokeWidth: 3 })
      }
    )
  ] });
}
const Btn = React.forwardRef(
  function Btn2({ label, onClick, active, children, ...rest }, ref) {
    return /* @__PURE__ */ jsx(
      "button",
      {
        ref,
        type: "button",
        "aria-label": label,
        onClick,
        ...rest,
        onMouseDown: (e) => {
          e.preventDefault();
          rest.onMouseDown?.(e);
        },
        className: `flex shrink-0 items-center justify-center rounded-[6px] px-1.5 py-1 text-white opacity-90 transition hover:scale-[1.08] hover:opacity-100 ${active ? "bg-white/20" : ""}`,
        children
      }
    );
  }
);
function SpeedMenu({ rate, label, normal, onRate }) {
  const [open, setOpen] = React.useState(false);
  const wrap = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const away = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", away, true);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);
  return /* @__PURE__ */ jsxs("div", { ref: wrap, className: "relative", children: [
    /* @__PURE__ */ jsx(Tooltip, { label: open ? void 0 : label, shortcut: "S", children: /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": label,
        "aria-expanded": open,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => setOpen((o) => !o),
        className: mediaButton(open || rate !== 1, 24),
        children: /* @__PURE__ */ jsx(SpeedFace, { speed: rate })
      }
    ) }),
    open ? /* @__PURE__ */ jsxs("div", { role: "menu", "aria-label": label, className: "of-menu absolute bottom-[44px] right-0 z-30 min-w-[150px]", children: [
      /* @__PURE__ */ jsx("div", { className: "of-menu-header", children: label }),
      [...PLAYBACK_SPEEDS].reverse().map((s) => /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          role: "menuitemradio",
          "aria-checked": s === rate,
          onClick: () => {
            onRate(s);
            setOpen(false);
          },
          className: "of-menu-item",
          children: [
            /* @__PURE__ */ jsx("span", { className: "min-w-0 flex-1 truncate", children: s === 1 ? normal : `${s}×` }),
            s === rate ? /* @__PURE__ */ jsx(Check, { "aria-hidden": true }) : null
          ]
        },
        s
      ))
    ] }) : null
  ] });
}
function Keys({ keys, small = false }) {
  return /* @__PURE__ */ jsx("span", { className: "flex shrink-0 items-center gap-1", children: keys.map((k) => /* @__PURE__ */ jsx("kbd", { className: `grid place-items-center rounded-[5px] border border-[color:var(--border-strong)] bg-[var(--bg-raised)] font-sans font-medium text-[var(--text)] shadow-[0_1px_0_var(--border-strong)] ${small ? "h-[18px] min-w-[18px] px-1 text-[10.5px]" : "h-6 min-w-6 px-1.5 text-[12px]"}`, children: k }, k)) });
}
function SheetBody({ steps, keysTitle: keysTitle2, groups }) {
  return /* @__PURE__ */ jsxs("div", { children: [
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-4 gap-4", children: steps.map((step, i) => /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2", children: [
      /* @__PURE__ */ jsx(Art, { kind: step.art }),
      /* @__PURE__ */ jsxs("div", { className: "mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text)]", children: [
        /* @__PURE__ */ jsx("span", { className: "grid h-[18px] w-[18px] place-items-center rounded-full bg-white/10 text-[10.5px] text-[var(--text-muted)]", children: i + 1 }),
        step.title
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-[12px] leading-[1.55] text-[var(--text-muted)]", children: step.text })
    ] }, step.art)) }),
    /* @__PURE__ */ jsxs("div", { className: "mt-5", children: [
      /* @__PURE__ */ jsx("div", { className: "mb-3 text-[11px] font-medium uppercase tracking-wide text-[var(--text-faint)]", children: keysTitle2 }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-x-10 gap-y-2", children: groups.flatMap((group) => group.items).map((s) => /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3 text-[12.5px] text-[var(--text-muted)]", children: [
        /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate", children: s.label }),
        /* @__PURE__ */ jsx(Keys, { keys: s.keys, small: true })
      ] }, s.label)) })
    ] })
  ] });
}
function Art({ kind }) {
  const frames = /* @__PURE__ */ jsx("span", { className: "flex h-[22px] w-full overflow-hidden rounded-[5px] ring-1 ring-inset ring-white/10", children: ["#3a4a5c", "#5c4636", "#2f4d47", "#4b3a58", "#5a5235", "#34485e"].map((c) => /* @__PURE__ */ jsx("span", { className: "h-full flex-1 border-r border-black/30", style: { background: c } }, c)) });
  const lane = (children) => /* @__PURE__ */ jsx("span", { className: "relative mb-[3px] block h-[11px] w-full rounded-[4px] bg-white/[.06]", children });
  return /* @__PURE__ */ jsx("div", { className: "relative grid h-[84px] place-items-center overflow-hidden rounded-[10px] bg-black/35 px-4 ring-1 ring-inset ring-white/[.06]", children: kind === "watch" ? /* @__PURE__ */ jsxs("span", { className: "relative w-full", children: [
    lane(),
    /* @__PURE__ */ jsxs("span", { className: "relative block", children: [
      frames,
      /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 left-[46%] w-[2px] bg-white shadow-[0_0_6px_white]" }),
      /* @__PURE__ */ jsx("span", { className: "absolute -bottom-[14px] left-[46%] -translate-x-1/2 text-[11px] leading-none text-white/80", children: "⟷" })
    ] }),
    /* @__PURE__ */ jsx("span", { className: "mt-[16px] block h-[4px] w-full rounded-full bg-white/10", children: /* @__PURE__ */ jsx("span", { className: "block h-full w-[40%] translate-x-[30%] rounded-full bg-white/50" }) })
  ] }) : kind === "time" ? /* @__PURE__ */ jsxs("span", { className: "relative w-full", children: [
    lane(/* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx("span", { className: "absolute left-[22%] top-1/2 grid h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--accent)] text-[7.5px] font-bold text-[var(--on-accent)]", children: "1" }),
      /* @__PURE__ */ jsx("span", { className: "absolute inset-y-[1px] left-[52%] w-[30%] rounded-[3px] bg-[color-mix(in_srgb,var(--accent)_40%,transparent)] shadow-[inset_0_0_0_1px_var(--accent)]" }),
      /* @__PURE__ */ jsx("span", { className: "absolute left-[52%] top-1/2 grid h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--accent)] text-[7.5px] font-bold text-[var(--on-accent)]", children: "2" })
    ] })),
    /* @__PURE__ */ jsxs("span", { className: "relative block", children: [
      frames,
      /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 left-[22%] w-[2px] -translate-x-1/2 bg-[var(--accent)]" }),
      /* @__PURE__ */ jsx("span", { className: "absolute inset-y-0 left-[52%] w-[30%] bg-[color-mix(in_srgb,var(--accent)_22%,transparent)]" })
    ] })
  ] }) : kind === "picture" ? /* @__PURE__ */ jsxs("span", { className: "relative block h-[60px] w-[106px] overflow-hidden rounded-[5px] bg-gradient-to-br from-[#4a5a70] to-[#2b2f3a] ring-1 ring-inset ring-white/10", children: [
    /* @__PURE__ */ jsx("span", { className: "absolute bottom-0 left-[18%] h-[60%] w-[26%] rounded-t-full bg-black/35" }),
    /* @__PURE__ */ jsx("span", { className: "absolute left-[48%] top-[22%] h-[50%] w-[38%] rounded-[2px] border-[1.5px] border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]" }),
    /* @__PURE__ */ jsx("span", { className: "absolute left-[48%] top-[22%] grid h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[3px] bg-[var(--accent)] text-[7.5px] font-bold text-[var(--on-accent)]", children: "3" })
  ] }) : /* @__PURE__ */ jsxs("span", { className: "flex w-full flex-col gap-1.5 rounded-[8px] bg-white/[.06] p-2", children: [
    /* @__PURE__ */ jsx("span", { className: "flex gap-1", children: ["1", "2", "3"].map((n) => /* @__PURE__ */ jsx("span", { className: "grid h-[13px] min-w-[13px] place-items-center rounded-full bg-[var(--accent)] px-1 text-[8px] font-bold text-[var(--on-accent)]", children: n }, n)) }),
    /* @__PURE__ */ jsx("span", { className: "block h-[5px] w-[85%] rounded-full bg-white/30" }),
    /* @__PURE__ */ jsx("span", { className: "block h-[5px] w-[60%] rounded-full bg-white/20" })
  ] }) });
}
function Stage({ stage, folder, preview, time, onInfo, marks, clock: clock2, playing, hint, idle, unread, onFit, onToggle, onDragStart, onBox, onRemove, removeLabel, stateOf, onHoverMark }) {
  const room = React.useRef(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useLayoutEffect(() => {
    const el = room.current;
    if (!el) return;
    const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const k = Math.max(0, Math.min(size.w / stage.w, size.h / stage.h));
  const box = { w: Math.round(stage.w * k), h: Math.round(stage.h * k) };
  React.useEffect(() => {
    onFit(box.w);
  }, [box.w, onFit]);
  const [drag, setDrag] = React.useState(null);
  const [inside, setInside] = React.useState(false);
  const at = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: Math.max(0, Math.min(r.width, e.clientX - r.left)), y: Math.max(0, Math.min(r.height, e.clientY - r.top)) };
  };
  return /* @__PURE__ */ jsxs("div", { ref: room, className: "relative grid min-h-0 flex-1 place-items-center", children: [
    /* @__PURE__ */ jsxs("div", { className: "relative overflow-hidden rounded-[8px] bg-black [clip-path:inset(0_round_8px)]", style: { width: box.w, height: box.h }, children: [
      /* @__PURE__ */ jsx(Preview, { ref: preview, folder, stage, time, onInfo }),
      /* @__PURE__ */ jsxs(
        "div",
        {
          "data-capture-hide": "",
          className: `absolute inset-0 ${idle ? "pointer-events-none" : drag || !playing ? "cursor-crosshair" : "cursor-default"}`,
          onPointerEnter: () => setInside(true),
          onPointerLeave: () => setInside(false),
          onPointerDown: (e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = at(e);
            setDrag({ x1: p.x, y1: p.y, x2: p.x, y2: p.y });
          },
          onPointerMove: (e) => {
            if (!drag) return;
            const p = at(e);
            if (Math.abs(drag.x2 - drag.x1) < REGION_MIN_PX && Math.abs(p.x - drag.x1) >= REGION_MIN_PX) onDragStart();
            setDrag({ ...drag, x2: p.x, y2: p.y });
          },
          onPointerUp: () => {
            if (!drag) return;
            const d = drag;
            setDrag(null);
            if (Math.abs(d.x2 - d.x1) < REGION_MIN_PX || Math.abs(d.y2 - d.y1) < REGION_MIN_PX) {
              if (Math.abs(d.x2 - d.x1) < REGION_MIN_PX && Math.abs(d.y2 - d.y1) < REGION_MIN_PX) onToggle();
              return;
            }
            const x = Math.min(d.x1, d.x2) / k, y = Math.min(d.y1, d.y2) / k;
            onBox({ x: Math.round(x), y: Math.round(y), w: Math.round(Math.abs(d.x2 - d.x1) / k), h: Math.round(Math.abs(d.y2 - d.y1) / k) });
          },
          children: [
            drag && Math.abs(drag.x2 - drag.x1) >= REGION_MIN_PX ? /* @__PURE__ */ jsx(
              "span",
              {
                className: "absolute rounded-[4px] border-2 border-[color:var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]",
                style: { left: Math.min(drag.x1, drag.x2), top: Math.min(drag.y1, drag.y2), width: Math.abs(drag.x2 - drag.x1), height: Math.abs(drag.y2 - drag.y1) }
              }
            ) : null,
            /* @__PURE__ */ jsx(Boxes, { marks, clock: clock2, k, onRemove, removeLabel, stateOf, onHover: onHoverMark })
          ]
        }
      ),
      unread ? /* @__PURE__ */ jsx("div", { className: "pointer-events-none absolute inset-0 grid place-items-center p-8 text-[13px] text-[var(--text-muted)]", children: unread }) : null
    ] }),
    /* @__PURE__ */ jsx("div", { "data-capture-hide": "", className: "pointer-events-none absolute inset-x-0 top-4 z-10 flex flex-col items-center gap-2 px-4", children: hint && inside && !drag && !playing && !idle && !unread ? /* @__PURE__ */ jsxs("span", { className: "flex h-8 items-center gap-1.5 rounded-full bg-black/65 px-3.5 text-[12px] font-medium text-white shadow-[0_8px_24px_rgb(0_0_0/.35)] backdrop-blur-xl", children: [
      /* @__PURE__ */ jsx(SquareDashed, { size: 13, className: "text-[var(--accent)]" }),
      hint
    ] }) : null })
  ] });
}
function Boxes({ marks, clock: clock2, k, onRemove, removeLabel, stateOf, onHover }) {
  const t = useClock(clock2);
  return /* @__PURE__ */ jsx(Fragment, { children: marks.map((m) => {
    if (m.ref.kind !== "region") return null;
    const state = stateOf(m.ref);
    const now = Math.abs(m.ref.time - t) < 0.08;
    if (!now && !state) return null;
    return /* @__PURE__ */ jsxs(
      "span",
      {
        className: "absolute rounded-[3px] transition-[box-shadow,background-color]",
        onPointerEnter: () => onHover(m.ref),
        onPointerLeave: () => onHover(null),
        style: {
          left: m.ref.box.x * k,
          top: m.ref.box.y * k,
          width: m.ref.box.w * k,
          height: m.ref.box.h * k,
          border: `2px ${now ? "solid" : "dashed"} var(--accent)`,
          boxShadow: state ? "0 0 0 1px rgb(0 0 0 / .45), 0 0 0 4px color-mix(in srgb, var(--accent) 35%, transparent), 0 0 24px color-mix(in srgb, var(--accent) 45%, transparent)" : "0 0 0 1px rgb(0 0 0 / .45), inset 0 0 0 1px rgb(0 0 0 / .25)",
          background: `color-mix(in srgb, var(--accent) ${state ? 16 : 8}%, transparent)`
        },
        children: [
          state === "flash" ? /* @__PURE__ */ jsx("span", { className: "pointer-events-none absolute -inset-[2px] animate-ping rounded-[4px] border-2 border-[var(--accent)]", style: { animationIterationCount: 2 } }) : null,
          /* @__PURE__ */ jsx("span", { className: "pointer-events-none absolute -left-[10px] -top-[10px] grid h-5 min-w-5 place-items-center rounded-[6px] bg-[var(--accent)] px-1 text-[11px] font-semibold text-[var(--on-accent)] shadow", children: m.n }),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              "aria-label": `${removeLabel} ${m.n}`,
              title: removeLabel,
              onPointerDown: (e) => e.stopPropagation(),
              onClick: (e) => {
                e.stopPropagation();
                onRemove(m);
              },
              className: "absolute -right-[10px] -top-[10px] grid h-5 w-5 place-items-center rounded-full bg-[var(--bg-raised)] text-[var(--text)] shadow ring-1 ring-[var(--border-strong)] transition hover:bg-[var(--err)] hover:text-white",
              children: /* @__PURE__ */ jsx(X, { size: 12, strokeWidth: 2.4 })
            }
          )
        ]
      },
      m.n
    );
  }) });
}
addPluginWords("screening", /* @__PURE__ */ Object.assign({ "../i18n/en.json": __vite_glob_0_0, "../i18n/es.json": __vite_glob_0_1, "../i18n/ja.json": __vite_glob_0_2, "../i18n/ko.json": __vite_glob_0_3, "../i18n/zh-CN.json": __vite_glob_0_4 }));
function useWords() {
  const t = useT();
  return React.useCallback((key, values = {}) => Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(`plugin.screening.${key}`)), [t]);
}
const STAGE = { w: 1920, h: 1080 };
const STEP_S = 5;
const FRAME_S = 1 / 30;
const SPEEDS = [1, 1.5, 2];
const FLASH_MS = 1600;
const LESSON_KEY = (lesson) => `openfilm.screening.used.${lesson}`;
function useLessons() {
  const [used, setUsed] = React.useState(() => {
    const read = (lesson) => {
      try {
        return localStorage.getItem(LESSON_KEY(lesson)) === "1";
      } catch {
        return false;
      }
    };
    return { box: read("box"), moment: read("moment"), range: read("range"), zoom: read("zoom") };
  });
  const learn = React.useCallback((lesson) => {
    setUsed((was) => was[lesson] ? was : { ...was, [lesson]: true });
    try {
      localStorage.setItem(LESSON_KEY(lesson), "1");
    } catch {
    }
  }, []);
  return [used, learn];
}
function blocksOf(film, spans) {
  const placed = new Map(spans.map((s) => [s.id, s]));
  const picture = [], sound = [];
  (film?.tracks ?? []).forEach((track, i) => {
    if (track.hidden) return;
    for (const clip of track.clips) {
      const span = placed.get(clip.id);
      if (!span || clip.disabled) continue;
      const block = { clip, track: i, at: span.at, end: span.end, kind: filmClipKind(clip) === "audio" ? "sound" : "picture" };
      (block.kind === "sound" ? sound : picture).push(block);
    }
  });
  picture.sort((a, b) => b.track - a.track);
  return { picture, sound };
}
function Screening({ projectId, plugin }) {
  const w = useWords();
  const state = useProject(projectId);
  const [film, setFilm] = React.useState(null);
  const [unread, setUnread] = React.useState(false);
  const [info, setInfo] = React.useState(null);
  const time = React.useMemo(() => clock(0), []);
  const [playing, setPlaying] = React.useState(false);
  const [speed2, setSpeed] = React.useState(1);
  const [used, learn] = useLessons();
  const [shownView, setShownView] = React.useState({ from: 0, span: 0 });
  const scrubber = React.useRef(null);
  const [fit, setFit] = React.useState(0);
  const [cues, setCues] = React.useState([]);
  const [draft, setDraft] = React.useState([]);
  const [copied2, setCopied] = React.useState([]);
  const preview = React.useRef(null);
  const player = React.useRef(null);
  player.current ??= new Player();
  const block = useBlock(plugin, "screening");
  const shown = state?.shown === plugin;
  const shownRef = React.useRef(shown);
  shownRef.current = shown;
  const folder = state?.film ?? null;
  const stage = film?.stage ?? STAGE;
  const duration = info?.duration ?? 0;
  const read = React.useCallback(async () => {
    try {
      const got = await filmOf(projectId).read();
      if (!got.value) {
        setUnread(!got.missing);
        return;
      }
      setUnread(false);
      setFilm(got.value);
    } catch {
      setUnread(true);
    }
  }, [projectId]);
  React.useEffect(() => {
    void read();
    return filmOf(projectId).subscribe(() => {
      void read();
    });
  }, [projectId, read]);
  React.useEffect(() => {
    const p = player.current;
    p.onAnchor = (anchor) => preview.current?.play?.(anchor);
    return () => {
      p.onAnchor = null;
      p.close();
    };
  }, []);
  React.useEffect(() => {
    if (film) preview.current?.update(film);
  }, [film, folder]);
  const onInfo = React.useCallback((next) => {
    setInfo(next);
    if (folder) player.current.load(new URL(folder).origin, next.sounds, next.duration);
    if (!player.current.playing) preview.current?.seek(player.current.time());
  }, [folder]);
  const seek = React.useCallback((t) => {
    const p = player.current;
    const at = Math.max(0, Math.min(t, p.duration || t));
    p.seek(at);
    if (!p.playing) preview.current?.seek(at);
    time.set(at);
  }, [time]);
  const pause2 = React.useCallback(() => {
    const p = player.current;
    if (!p.playing) return;
    p.pause();
    preview.current?.seek(p.time());
    setPlaying(false);
    time.set(p.time());
  }, [time]);
  const play2 = React.useCallback(() => {
    const p = player.current;
    if (p.playing || !p.duration) return;
    if (p.time() >= p.duration - 0.05) seek(0);
    void p.play();
    setPlaying(true);
  }, [seek]);
  const toggle = React.useCallback(() => {
    if (player.current.playing) pause2();
    else play2();
  }, [pause2, play2]);
  const rate = React.useCallback((next) => {
    player.current.setRate(next);
    setSpeed(next);
  }, []);
  const cycleSpeed = React.useCallback(() => {
    setSpeed((s) => {
      const next = SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length];
      player.current.setRate(next);
      return next;
    });
  }, []);
  const [sound, setSound] = React.useState({ volume: 1, muted: false });
  const heard = () => setSound({ volume: player.current.volume, muted: player.current.muted });
  const room = React.useRef(null);
  const [full, setFull] = React.useState(false);
  React.useEffect(() => {
    const change = () => setFull(document.fullscreenElement === room.current && room.current != null);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  const toggleFull = React.useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void room.current?.requestFullscreen();
  }, []);
  React.useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const p = player.current;
      const t = p.time();
      time.set(t);
      if (!p.playing || t >= p.duration - 1e-3) {
        pause2();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, pause2, time]);
  React.useEffect(() => {
    if (!shown) pause2();
  }, [shown, pause2]);
  React.useEffect(() => {
    if (!film || !folder) {
      setCues([]);
      return;
    }
    let live = true;
    const tracks = film.tracks.flatMap((track) => track.captions && !track.hidden ? [track.captions.src] : []);
    void Promise.all(tracks.map((src) => fetch(new URL(src, folder)).then((r) => r.ok ? r.text() : "").catch(() => ""))).then((texts) => {
      if (live) setCues(texts.flatMap((text) => cuesOf(text)));
    });
    return () => {
      live = false;
    };
  }, [film, folder]);
  const blocks = React.useMemo(() => blocksOf(film, info?.spans ?? []), [film, info]);
  const [lit, setLit] = React.useState(null);
  const [flash, setFlash] = React.useState(null);
  const found = React.useCallback((ref) => setFlash((was) => ({ ref, seq: (was?.seq ?? 0) + 1 })), []);
  React.useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);
  const stateOf = React.useCallback((ref) => flash && sameRef(flash.ref, ref) ? "flash" : lit && sameRef(lit, ref) ? "lit" : null, [flash, lit]);
  const hoverMark = React.useCallback((ref) => chat.hover?.(ref ? filmReference(ref, stage, plugin) : null), [stage, plugin]);
  const goNow = React.useRef(() => {
  });
  goNow.current = (t) => {
    pause2();
    seek(t);
  };
  const blocksRef = React.useRef(blocks);
  blocksRef.current = blocks;
  useProvide(plugin, {
    opens: ["film.html"],
    /* the chat's pill under the pointer, and the message's things, when they are the film's (numbered as the chat numbers them) */
    hover: (reference) => setLit(filmRefOf(reference)),
    draft: (references, numbers) => setDraft(references.flatMap((reference, i) => {
      const ref = filmRefOf(reference);
      return ref ? [{ n: numbers[i] ?? i + 1, ref }] : [];
    })),
    show: (link) => {
      const fragment = links.parse(link)?.fragment ?? null;
      const time2 = links.time(fragment), box = links.box(fragment);
      if (time2) {
        const at = "at" in time2 ? time2.at : time2.start;
        goNow.current(at);
        found(box ? { kind: "region", time: at, box, clipIds: [], texts: [] } : "at" in time2 ? { kind: "time", time: at } : { kind: "range", start: time2.start, end: time2.end, clipIds: [] });
        return;
      }
      const clip = fragment ? [...blocksRef.current.picture, ...blocksRef.current.sound].find((b) => b.clip.id === fragment) : void 0;
      if (clip) goNow.current(clip.at);
    }
  });
  const refer = React.useCallback((ref) => {
    if (chat.refer) {
      chat.refer(filmReference(ref, stage, plugin));
      if (state?.chat && !state.chat.open) state.chat.toggle();
      return;
    }
    void navigator.clipboard?.writeText(linkOf(ref)).catch(() => {
    });
    setCopied((list) => [...list, ref]);
    toast(w("copied"));
  }, [state?.chat, w, stage, plugin]);
  const marks = chat.refer ? draft : copied2.map((ref, i) => ({ n: i + 1, ref }));
  const unrefer = React.useCallback((ref) => {
    if (chat.refer) chat.unrefer?.(filmReference(ref, stage, plugin));
    else setCopied((list) => list.filter((r) => r !== ref));
  }, [stage, plugin]);
  const now = () => player.current.time();
  const pointMoment = React.useCallback((at) => {
    pause2();
    if (at != null) {
      seek(at);
      learn("moment");
    }
    refer(momentRef(projectId, (at ?? player.current.time()) * 1e3));
  }, [pause2, seek, learn, refer, projectId]);
  const pointBox = (box) => {
    pause2();
    learn("box");
    const t = now();
    const lines = box.y + box.h > stage.h * 0.65 ? cues.filter((c) => t >= c.start && t < c.end).map((c) => c.text) : [];
    refer(regionRef(projectId, t * 1e3, box, { clipIds: blocks.picture.filter((b) => t >= b.at && t < b.end).map((b) => b.clip.id), texts: lines }, stage));
  };
  const pointRange = (start, end) => {
    if (end - start < 0.1) return;
    learn("range");
    refer({ kind: "range", start, end, clipIds: [...blocks.picture, ...blocks.sound].filter((x) => x.end > start && x.at < end).map((x) => x.clip.id) });
  };
  const goTo = (mark) => {
    const t = timeOf(mark.ref);
    if (t == null) return;
    pause2();
    seek(t);
    found(mark.ref);
    chat.hover?.(filmReference(mark.ref, stage, plugin));
    setTimeout(() => chat.hover?.(null), FLASH_MS);
  };
  const onView = React.useCallback((view) => {
    setShownView(view);
    if (duration && view.span < duration - 1e-3) learn("zoom");
  }, [duration, learn]);
  const closer = duration > 0 && shownView.span > 0 && shownView.span < duration - 1e-3;
  const decimals = closer ? shownView.span <= 4 ? 2 : 1 : 0;
  const frameAt = React.useCallback((t, width, step) => {
    for (let i = blocks.picture.length - 1; i >= 0; i--) {
      const b = blocks.picture[i];
      if (t < b.at || t >= b.end) continue;
      const path = b.clip.src.split("#")[0];
      const file = state?.files.find((f) => f.path === path);
      const still = file?.kind === "image";
      const unit = step < 0.1 ? FRAME_S * 1e3 : 100;
      const from = b.clip.time?.[0] ?? 0;
      const speed22 = b.clip.speed ?? 1;
      const to = b.clip.time?.[1] ?? from + (b.end - b.at) * speed22;
      const sec = b.clip.reverse ? to - (t - b.at) * speed22 : from + (t - b.at) * speed22;
      const quantized = Math.round(Math.round(sec * 1e3 / unit) * unit);
      const ms = still ? 0 : b.clip.reverse ? Math.max(Math.round(from * 1e3), Math.min(Math.ceil(to * 1e3) - 1, quantized)) : quantized;
      return `/api/projects/${encodeURIComponent(projectId)}/media?what=frame&path=${encodeURIComponent(path)}&ms=${ms}&w=${width}${file ? `&v=${file.mtimeMs}` : ""}`;
    }
    return void 0;
  }, [blocks, state?.files, projectId]);
  React.useEffect(() => {
    const steps = ["watch", "time", "picture", "say"].map((art) => ({ art, title: w(`${art}Title`), text: w(`${art}Text`) }));
    const groups = [
      { title: w("gWatch"), items: [
        { keys: ["Space", "K"], label: w("kPlay") },
        { keys: ["←", "→"], label: w("kStep") },
        { keys: ["⇧", "←", "→"], label: w("kFrame") },
        { keys: ["+", "−"], label: w("kZoom") },
        { keys: ["0"], label: w("kWhole") },
        { keys: ["S"], label: w("kSpeed") },
        { keys: ["F"], label: w("kFull") }
      ] },
      { title: w("gPoint"), items: [{ keys: ["M"], label: w("kMoment") }, { keys: ["Esc"], label: w("kCancel") }] }
    ];
    help.set(plugin, (into) => {
      const root = createRoot(into, { identifierPrefix: "screening-help-" });
      root.render(/* @__PURE__ */ jsx(SheetBody, { steps, keysTitle: w("keysTitle"), groups }));
      return () => queueMicrotask(() => root.unmount());
    });
    return () => help.set(plugin, null);
  }, [w, plugin]);
  React.useEffect(() => {
    if (!shown) return;
    const press = (e) => {
      const el = e.target;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || el?.closest('input, textarea, [contenteditable="true"], [role="dialog"], [data-studio-host-panel]')) return;
      const take = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === " ") {
        take();
        toggle();
      } else if (key === "ArrowLeft" || key === "ArrowRight") {
        take();
        pause2();
        seek(now() + (key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? FRAME_S : STEP_S));
      } else if (key === "m") {
        take();
        pointMoment();
      } else if (key === "s") {
        take();
        cycleSpeed();
      } else if (key === "k") {
        take();
        toggle();
      } else if (key === "f") {
        take();
        toggleFull();
      } else if (key === "=" || key === "+") {
        take();
        scrubber.current?.zoomIn();
      } else if (key === "-") {
        take();
        scrubber.current?.zoomOut();
      } else if (key === "0") {
        take();
        scrubber.current?.whole();
      }
    };
    window.addEventListener("keydown", press, true);
    return () => window.removeEventListener("keydown", press, true);
  }, [shown, toggle, pause2, seek, pointMoment, cycleSpeed, toggleFull]);
  if (!state || !folder) return createPortal(/* @__PURE__ */ jsx("div", { className: "h-full bg-[var(--bg-viewer)]" }), block.slot);
  const empty = film != null && !blocks.picture.length && !blocks.sound.length;
  const idle = empty || !duration;
  return createPortal(
    /* @__PURE__ */ jsxs("div", { ref: room, "data-screening": "", className: `relative flex h-full min-h-0 w-full flex-col gap-2 px-6 pb-2 pt-4 text-[var(--text)] ${full ? "bg-black" : "bg-[var(--bg-viewer)]"}`, children: [
      /* @__PURE__ */ jsx(
        Stage,
        {
          stage,
          folder,
          preview,
          time: () => player.current?.time() ?? 0,
          onInfo,
          marks,
          clock: time,
          playing,
          hint: used.box ? null : w("teachBox"),
          unread: unread ? w("notRead") : null,
          removeLabel: w("remove"),
          idle,
          onFit: setFit,
          onToggle: toggle,
          onDragStart: pause2,
          onBox: pointBox,
          onRemove: (m) => unrefer(m.ref),
          stateOf,
          onHoverMark: hoverMark
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "mx-auto flex w-full shrink-0 flex-col", style: { maxWidth: Math.max(560, fit) }, children: [
        /* @__PURE__ */ jsx(Idle, { idle, children: /* @__PURE__ */ jsx(
          Scrubber,
          {
            ref: scrubber,
            duration,
            clock: time,
            aspect: stage.w / stage.h,
            frameAt,
            marks,
            words: {
              go: w("go"),
              remove: w("remove"),
              lane: used.moment && used.range ? null : w("laneEmpty"),
              laneHints: [...used.moment ? [] : [w("hintMoment")], ...used.range ? [] : [w("hintRange")]],
              barHints: used.zoom ? [] : [w("hintZoom")]
            },
            onSeek: (t) => {
              pause2();
              seek(t);
            },
            onMoment: pointMoment,
            onRange: pointRange,
            onGo: goTo,
            onRemove: unrefer,
            stateOf,
            onHoverMark: hoverMark,
            onView
          }
        ) }),
        /* @__PURE__ */ jsxs("div", { className: "-mx-1.5 flex h-10 items-center gap-0.5 text-white", children: [
          /* @__PURE__ */ jsxs(Idle, { idle, children: [
            /* @__PURE__ */ jsx(Tooltip, { label: playing ? w("pause") : w("play"), shortcut: "Space", children: /* @__PURE__ */ jsx(Btn, { label: playing ? w("pause") : w("play"), onClick: toggle, children: /* @__PURE__ */ jsx(Icon$1, { d: playing ? PATH_PAUSE : PATH_PLAY }) }) }),
            /* @__PURE__ */ jsx(
              VolumeControl,
              {
                volume: sound.volume,
                muted: sound.muted,
                titles: { mute: w("mute"), unmute: w("unmute") },
                onVolumeChange: (v) => {
                  player.current.setVolume(v);
                  heard();
                },
                onToggleMute: () => {
                  player.current.setMuted(!player.current.muted);
                  heard();
                }
              }
            ),
            /* @__PURE__ */ jsx(TimeNow, { source: time, decimals, duration })
          ] }),
          /* @__PURE__ */ jsx("span", { className: "flex-1" }),
          /* @__PURE__ */ jsx(Idle, { idle, children: /* @__PURE__ */ jsx(SpeedMenu, { rate: speed2, label: w("speed"), normal: w("speedNormal"), onRate: rate }) }),
          /* @__PURE__ */ jsx(Idle, { idle, children: /* @__PURE__ */ jsx(FullscreenButton, { full, label: full ? w("exitFull") : w("kFull"), shortcut: "F", size: 24, onClick: toggleFull }) })
        ] })
      ] })
    ] }),
    block.slot
  );
}
function Idle({ idle, children }) {
  return /* @__PURE__ */ jsx("div", { "aria-disabled": idle || void 0, inert: idle, className: `contents ${idle ? "[&>*]:pointer-events-none [&>*]:select-none [&>*]:opacity-35" : ""}`, children });
}
function TimeNow({ source, decimals, duration }) {
  const t = useClock(source);
  return /* @__PURE__ */ jsxs("span", { className: "ml-1.5 shrink-0 whitespace-nowrap text-[12.5px] tabular-nums text-white/90", children: [
    timeLabel(t, decimals),
    " ",
    /* @__PURE__ */ jsxs("span", { className: "text-white/60", children: [
      "/ ",
      timeLabel(duration)
    ] })
  ] });
}
class ScreeningWorkbench extends HTMLElement {
  #root = null;
  connectedCallback() {
    const projectId = this.getAttribute("project-id");
    if (!projectId || this.#root) return;
    this.style.display = "contents";
    this.#root = createRoot(this, { identifierPrefix: "screening-" });
    const plugin = this.getAttribute("plugin") || "screening";
    this.#root.render(/* @__PURE__ */ jsx(StrictMode, { children: /* @__PURE__ */ jsx(Screening, { projectId, plugin }) }));
  }
  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected || !this.#root) return;
      const root = this.#root;
      this.#root = null;
      root.unmount();
    });
  }
}
const style = document.getElementById("openfilm-plugin-screening-styles") ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: "openfilm-plugin-screening-styles" }));
style.textContent = css;
export {
  ScreeningWorkbench as default
};
