/// <reference path="../src/assets.d.ts" />

import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import library from '3dmol/build/3Dmol-min.js?raw'
import { scaleRibbonRuntime, type RibbonShape } from '../src/protein/ribbon.ts'

interface Mesh { geometry: { geometryGroups: Array<{ vertexArray: Float32Array; vertices: number }> } }
interface Engine { drawCartoon(group: { add(mesh: Mesh): void }, atoms: object[], range: number[], quality: number): void }

function runtime(source: string): Engine {
  const scope: Record<string, unknown> = { console, TextEncoder, TextDecoder, navigator: { userAgent: 'geometry-test' }, document: {} }
  scope.window = scope
  runInNewContext(source, scope)
  return scope['3Dmol'] as Engine
}

const original = runtime(library)
const scaled = runtime(scaleRibbonRuntime(library))

/** Straight backbone with known orientation makes widths measurable without WebGL. */
function geometry(engine: Engine, secondary: string, widthScale = 1, thickness = 0.4, arrows = true, shape: RibbonShape = 'oval') {
  const atoms = [...secondary].flatMap((ss, index) => ['CA', 'O'].map((atom, side) => ({
    atom, elem: side === 0 ? 'C' : 'O', resn: 'ALA', resi: index + 1, chain: 'A', reschain: 0,
    ss, x: index * 3.8, y: side, z: 0, hetflag: false,
    style: { cartoon: { color: '#7399bb', ribbon: false, arrows, style: shape, thickness, widthScale } },
  })))
  const meshes: Mesh[] = []
  engine.drawCartoon({ add: mesh => meshes.push(mesh) }, atoms, [1, secondary.length], 10)
  const positions = meshes.flatMap(mesh => mesh.geometry.geometryGroups.flatMap(group => Array.from(group.vertexArray.subarray(0, group.vertices * 3))))
  expect(positions.length).toBeGreaterThan(0)
  expect(positions.every(Number.isFinite)).toBe(true)
  const ys = positions.filter((_value, index) => index % 3 === 1)
  const zs = positions.filter((_value, index) => index % 3 === 2)
  return { positions, width: Math.max(...ys) - Math.min(...ys), thickness: Math.max(...zs) - Math.min(...zs) }
}

describe('real 3Dmol ribbon geometry', () => {
  it('preserves stock mesh geometry at 100% width for every supported cross-section', () => {
    for (const shape of ['oval', 'rectangle', 'edged'] as const) {
      expect(geometry(scaled, 'hhccsssscc', 1, 0.4, true, shape).positions)
        .toEqual(geometry(original, 'hhccsssscc', 1, 0.4, true, shape).positions)
    }
  })

  it.each(['hhhhhhhh', 'cccccccc'])('widens %s independently of thickness', secondary => {
    const baseline = geometry(scaled, secondary)
    for (const scale of [1.25, 1.5, 2]) {
      const wider = geometry(scaled, secondary, scale)
      expect(wider.width / baseline.width).toBeCloseTo(scale, 5)
      expect(wider.thickness).toBeCloseTo(baseline.thickness, 5)
    }
    const thicker = geometry(scaled, secondary, 1, 0.8)
    expect(thicker.width).toBeCloseTo(baseline.width, 5)
    expect(thicker.thickness / baseline.thickness).toBeCloseTo(2, 5)
  })

  it('retains narrow coils and wide sheet arrowheads when the ribbon is widened', () => {
    const helix = geometry(scaled, 'hhhhhhhh', 1.25)
    const coil = geometry(scaled, 'cccccccc', 1.25)
    expect(helix.width).toBeCloseTo(3.25, 5)
    expect(coil.width).toBeCloseTo(1.25, 5)
    for (const scale of [1, 1.25, 2]) {
      const arrow = geometry(scaled, 'sssssscc', scale)
      const shaft = geometry(scaled, 'sssssscc', scale, 0.4, false)
      expect(arrow.width).toBeGreaterThan(shaft.width * 1.7)
    }
  })

  it('changes the cross-section geometry while retaining ribbon width', () => {
    const rounded = geometry(scaled, 'hhhhhhhh', 1.25, 0.4, true, 'oval')
    const flat = geometry(scaled, 'hhhhhhhh', 1.25, 0.4, true, 'rectangle')
    const edged = geometry(scaled, 'hhhhhhhh', 1.25, 0.4, true, 'edged')
    expect(rounded.width).toBeCloseTo(flat.width, 5)
    expect(edged.width).toBeCloseTo(flat.width, 5)
    expect(rounded.thickness).toBeGreaterThan(flat.thickness * 1.9)
    expect(edged.positions).not.toEqual(flat.positions)
  })
})
