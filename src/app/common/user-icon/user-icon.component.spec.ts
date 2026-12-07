import * as d3 from 'd3';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {User, UserService} from 'src/app/api/models/doubtfire-model';
import {UserIconComponent} from './user-icon.component';

const XLINK = 'http://www.w3.org/1999/xlink';

describe('UserIconComponent', () => {
  let fixture: ComponentFixture<UserIconComponent>;
  let component: UserIconComponent;
  const user = {name: 'Test Student', email: 'student@example.com'} as unknown as User;

  beforeEach(async () => {
    // The app loads d3 as a global script; jsdom has no canvas to measure text with.
    (globalThis as unknown as {d3: typeof d3}).d3 = d3;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      measureText: (text: string) => ({width: text.length * 5}),
    } as unknown as CanvasRenderingContext2D);

    await TestBed.configureTestingModule({
      declarations: [UserIconComponent],
      providers: [{provide: UserService, useValue: {currentUser: user}}],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function create(size: number): SVGElement {
    fixture = TestBed.createComponent(UserIconComponent);
    component = fixture.componentInstance;
    component.user = user;
    component.size = size;
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('svg');
  }

  it('sizes the svg before the icon is drawn', () => {
    // A digest that never finishes keeps the icon from being drawn.
    vi.stubGlobal('crypto', {subtle: {digest: () => new Promise(() => undefined)}});

    const svg = create(32);

    expect(svg.getAttribute('width')).toBe('32');
    expect(svg.getAttribute('height')).toBe('32');
  });

  it('draws the initials without a Gravatar image when crypto.subtle is missing', async () => {
    // Plain-HTTP origins have no crypto.subtle.
    vi.stubGlobal('crypto', {});

    const svg = create(32);
    await component.drawUserIcon();

    expect(svg.querySelector('circle')).not.toBeNull();
    expect(svg.querySelector('tspan')?.textContent).toBe('TS');
    expect(svg.querySelector('image')).toBeNull();
    expect(svg.getAttribute('width')).toBe('32');
  });

  it('draws the initials without a Gravatar image when hashing fails', async () => {
    vi.stubGlobal('crypto', {subtle: {digest: () => Promise.reject(new Error('blocked'))}});

    const svg = create(32);
    await component.drawUserIcon();

    expect(svg.querySelector('tspan')?.textContent).toBe('TS');
    expect(svg.querySelector('image')).toBeNull();
  });

  it('adds the Gravatar image when crypto.subtle is available', async () => {
    vi.stubGlobal('crypto', {subtle: {digest: () => Promise.resolve(new Uint8Array(32).buffer)}});

    const svg = create(32);
    await component.drawUserIcon();

    const href = svg.querySelector('image')?.getAttributeNS(XLINK, 'href');
    expect(href).toBe(
      `https://www.gravatar.com/avatar/${'0'.repeat(64)}.png?default=blank&size=128`,
    );
  });
});
