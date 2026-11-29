import React from 'react';
import DataTable from '../common/DataTable';

const ManagementTable = ({ columns, data, emptyMessage }) => {
  return <DataTable columns={columns} data={data} emptyMessage={emptyMessage} />;
};

export default ManagementTable;
