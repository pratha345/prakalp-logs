import React from "react";
import Pagination from "@mui/material/Pagination";
import Stack from "@mui/material/Stack";

const PaginationFooter = ({ page, count, handlePageChange }) => {
    return (
        <Stack
            direction="row"
            justifyContent="center"
            alignItems="center"
        >
            <Pagination
                count={count}
                page={page}
                onChange={handlePageChange}
                variant="outlined"
                color="primary"
            />
        </Stack>
    );
};

export default PaginationFooter;
