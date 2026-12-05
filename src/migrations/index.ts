import * as migration_20261204_071801_initial from './20261204_071801_initial';
import * as migration_20261204_104612_wave3_tool_components from './20261204_104612_wave3_tool_components';
import * as migration_20261204_105853_wave3b_tool_components from './20261204_105853_wave3b_tool_components';
import * as migration_20261204_112157_wave4a_tool_components from './20261204_112157_wave4a_tool_components';
import * as migration_20261204_113233_wave4b_tool_components from './20261204_113233_wave4b_tool_components';
import * as migration_20261204_114230_wave4c_tool_components from './20261204_114230_wave4c_tool_components';
import * as migration_20261204_115051_wave4d_tool_components from './20261204_115051_wave4d_tool_components';
import * as migration_20261204_123519_search_verification from './20261204_123519_search_verification';
import * as migration_20261204_131705_wave5a_tools_and_wave from './20261204_131705_wave5a_tools_and_wave';
import * as migration_20261205_154346_wave5b_tools from './20261205_154346_wave5b_tools';
import * as migration_20261205_170029_wave6a_tools_and_wave from './20261205_170029_wave6a_tools_and_wave';
import * as migration_20261205_205242_wave6b_tools from './20261205_205242_wave6b_tools';
import * as migration_20261205_210331_wave6c_tools from './20261205_210331_wave6c_tools';
import * as migration_20261205_211730_wave6d_tools from './20261205_211730_wave6d_tools';
import * as migration_20261205_212654_wave6e_tools from './20261205_212654_wave6e_tools';

export const migrations = [
  {
    up: migration_20261204_071801_initial.up,
    down: migration_20261204_071801_initial.down,
    name: '20261204_071801_initial',
  },
  {
    up: migration_20261204_104612_wave3_tool_components.up,
    down: migration_20261204_104612_wave3_tool_components.down,
    name: '20261204_104612_wave3_tool_components',
  },
  {
    up: migration_20261204_105853_wave3b_tool_components.up,
    down: migration_20261204_105853_wave3b_tool_components.down,
    name: '20261204_105853_wave3b_tool_components',
  },
  {
    up: migration_20261204_112157_wave4a_tool_components.up,
    down: migration_20261204_112157_wave4a_tool_components.down,
    name: '20261204_112157_wave4a_tool_components',
  },
  {
    up: migration_20261204_113233_wave4b_tool_components.up,
    down: migration_20261204_113233_wave4b_tool_components.down,
    name: '20261204_113233_wave4b_tool_components',
  },
  {
    up: migration_20261204_114230_wave4c_tool_components.up,
    down: migration_20261204_114230_wave4c_tool_components.down,
    name: '20261204_114230_wave4c_tool_components',
  },
  {
    up: migration_20261204_115051_wave4d_tool_components.up,
    down: migration_20261204_115051_wave4d_tool_components.down,
    name: '20261204_115051_wave4d_tool_components',
  },
  {
    up: migration_20261204_123519_search_verification.up,
    down: migration_20261204_123519_search_verification.down,
    name: '20261204_123519_search_verification',
  },
  {
    up: migration_20261204_131705_wave5a_tools_and_wave.up,
    down: migration_20261204_131705_wave5a_tools_and_wave.down,
    name: '20261204_131705_wave5a_tools_and_wave',
  },
  {
    up: migration_20261205_154346_wave5b_tools.up,
    down: migration_20261205_154346_wave5b_tools.down,
    name: '20261205_154346_wave5b_tools',
  },
  {
    up: migration_20261205_170029_wave6a_tools_and_wave.up,
    down: migration_20261205_170029_wave6a_tools_and_wave.down,
    name: '20261205_170029_wave6a_tools_and_wave',
  },
  {
    up: migration_20261205_205242_wave6b_tools.up,
    down: migration_20261205_205242_wave6b_tools.down,
    name: '20261205_205242_wave6b_tools',
  },
  {
    up: migration_20261205_210331_wave6c_tools.up,
    down: migration_20261205_210331_wave6c_tools.down,
    name: '20261205_210331_wave6c_tools',
  },
  {
    up: migration_20261205_211730_wave6d_tools.up,
    down: migration_20261205_211730_wave6d_tools.down,
    name: '20261205_211730_wave6d_tools',
  },
  {
    up: migration_20261205_212654_wave6e_tools.up,
    down: migration_20261205_212654_wave6e_tools.down,
    name: '20261205_212654_wave6e_tools'
  },
];
