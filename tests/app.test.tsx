// @vitest-environment jsdom
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, it, expect } from 'vitest';
import { App } from '../src/main';
afterEach(cleanup);
describe('report viewer', () => {
  it('filters cases, searches issue text and resets', () => {
    render(<App/>);
    expect(screen.getByText('33%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Passed 1'}));
    expect(screen.queryByText('refund-policy')).toBeNull();
    expect(screen.getByText('unknown-account')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'All 3'}));
    fireEvent.change(screen.getByRole('searchbox'), {target:{value:'baseline'}});
    expect(screen.getByText('refund-policy')).toBeTruthy();
    expect(screen.queryByText('shipment-status')).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Load sample'}));
    expect(screen.getByText('shipment-status')).toBeTruthy();
  });
  it('keeps the active report on bad imports and handles a valid empty report', async () => {
    const {container} = render(<App/>);
    const input=container.querySelector<HTMLInputElement>('input[type=file]')!;
    const makeFile=(name:string,text:string)=>({name,size:text.length,text:async()=>text});
    fireEvent.change(input,{target:{files:[makeFile('broken.json','{}')]}});
    await waitFor(()=>expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText('33%')).toBeTruthy();
    fireEvent.change(input,{target:{files:[makeFile('empty.json','{"passed":0,"failed":0,"results":[]}')]}});
    await waitFor(()=>expect(screen.getByText('No matching cases')).toBeTruthy());
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
