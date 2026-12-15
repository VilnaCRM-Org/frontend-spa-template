import { writeShardSlice } from './mutation-baseline-files';
import { shardMutateFiles } from './mutation-scope.mjs';

console.log(
  await writeShardSlice({
    root: process.cwd(),
    env: process.env,
    shardFiles: shardMutateFiles,
  })
);
