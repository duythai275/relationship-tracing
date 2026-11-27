import classNames from 'classnames'
import { Layout } from '../Layout.jsx'
import { topbarLayoutStyles } from './TopbarLayout.styles'
import { LayoutContent } from '../LayoutContent.jsx'

export const TopbarLayout = ({ className, style, children }) => (
    <Layout
        className={classNames(
            className,
            topbarLayoutStyles.className,
            'topbarLayoutContainer'
        )}
        style={{ display: 'flex', flexDirection: 'column', ...style }}
    >
        {topbarLayoutStyles.styles}
        {children[0]}
        <LayoutContent>{children[1]}</LayoutContent>
    </Layout>
)
